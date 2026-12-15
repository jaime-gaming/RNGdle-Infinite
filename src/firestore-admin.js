import { unpackVaultSave } from "./save-codec.js";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const FIRESTORE_API = "https://firestore.googleapis.com/v1";

// The reason travels with the error so the Worker log names the failing
// request (a 403 from Firestore, a rejected service account, a timeout) instead
// of repeating one sentence for every dependency.
export class FirestoreServiceUnavailable extends Error {
  constructor(reason = "Cloud security could not be verified right now.") {
    super(reason);
    this.name = "FirestoreServiceUnavailable";
    this.reason = reason;
  }
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function encodeJson(value) {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function pemToBytes(value) {
  if (typeof value !== "string")
    throw new FirestoreServiceUnavailable(
      "the service-account private key is missing",
    );
  const normalized = value.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
  const encoded = normalized
    .replace(/-----BEGIN (?:RSA )?PRIVATE KEY-----/g, "")
    .replace(/-----END (?:RSA )?PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  if (!encoded)
    throw new FirestoreServiceUnavailable(
      "the service-account private key is missing",
    );
  try {
    const binary = atob(encoded);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    throw new FirestoreServiceUnavailable(
      "the service-account private key is not valid base64",
    );
  }
}

function decodeBase64JsonObject(text) {
  const compact = text.replace(/\s/g, "");
  if (
    compact.length < 32 ||
    compact.startsWith("{") ||
    !/^[A-Za-z0-9+/_-]+={0,2}$/.test(compact)
  )
    return null;
  try {
    const standard = compact.replace(/-/g, "+").replace(/_/g, "/");
    const padded = standard + "=".repeat((4 - (standard.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parsed = JSON.parse(decoded.trim().replace(/^\uFEFF/, ""));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function escapeRawNewlinesInJsonStrings(text) {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        out += ch;
        inString = false;
        continue;
      }
      if (ch === "\r") {
        if (text[i + 1] === "\n") i += 1;
        out += "\\n";
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

function parseServiceAccountCandidate(raw) {
  let text = raw.trim().replace(/^\uFEFF/, "");
  for (let depth = 0; depth < 3; depth += 1) {
    const trimmed = text.trim();
    if (!(trimmed.startsWith('"') && trimmed.endsWith('"'))) break;
    try {
      const unwrapped = JSON.parse(trimmed);
      if (typeof unwrapped !== "string") break;
      text = unwrapped;
    } catch {
      break;
    }
  }
  const attempts = [text];
  if (
    text.length > 1 &&
    (text.startsWith('"') || text.startsWith("'") || text.startsWith("`")) &&
    text.endsWith(text[0])
  ) {
    const inner = text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    attempts.push(inner);
    if (inner.includes("\n") || inner.includes("\r")) {
      attempts.push(escapeRawNewlinesInJsonStrings(inner));
    }
  }
  if (text.includes("\n") || text.includes("\r")) {
    attempts.push(escapeRawNewlinesInJsonStrings(text));
  }
  for (const attempt of attempts) {
    let parsed;
    try {
      parsed = JSON.parse(attempt);
    } catch {
      continue;
    }
    for (let depth = 0; typeof parsed === "string" && depth < 2; depth += 1) {
      const inner = parsed.trim().replace(/^\uFEFF/, "");
      try {
        parsed = JSON.parse(inner);
      } catch {
        try {
          parsed = JSON.parse(escapeRawNewlinesInJsonStrings(inner));
        } catch {
          parsed = decodeBase64JsonObject(inner);
          break;
        }
      }
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      return parsed;
  }
  return decodeBase64JsonObject(text);
}

export async function readServiceAccountValue(binding) {
  if (!binding) return binding;
  if (typeof binding === "string") return binding;
  if (typeof binding.get === "function") {
    try {
      return await binding.get();
    } catch {
      return "";
    }
  }
  return binding;
}

export function readServiceAccount(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const privateKey =
      typeof value.private_key === "string"
        ? value.private_key.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n")
        : "";
    if (
      value.type !== "service_account" ||
      typeof value.client_email !== "string" ||
      !value.client_email.includes("@") ||
      !privateKey.trim()
    )
      throw new FirestoreServiceUnavailable(
        "FIREBASE_SERVICE_ACCOUNT_JSON is not a service-account key",
      );
    return { ...value, private_key: privateKey };
  }
  if (typeof value !== "string" || !value.trim())
    throw new FirestoreServiceUnavailable(
      "FIREBASE_SERVICE_ACCOUNT_JSON is empty",
    );
  if (value.length > 32_000)
    throw new FirestoreServiceUnavailable(
      "FIREBASE_SERVICE_ACCOUNT_JSON is longer than 32000 characters",
    );
  const account = parseServiceAccountCandidate(value);
  if (!account)
    throw new FirestoreServiceUnavailable(
      "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON",
    );
  const privateKey =
    typeof account.private_key === "string"
      ? account.private_key.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n")
      : "";
  if (
    account.type !== "service_account" ||
    typeof account.client_email !== "string" ||
    !account.client_email.includes("@") ||
    !privateKey.trim()
  )
    throw new FirestoreServiceUnavailable(
      "FIREBASE_SERVICE_ACCOUNT_JSON is not a service-account key",
    );
  return { ...account, private_key: privateKey };
}

export function createFirebaseAdminTokenProvider({
  fetcher = fetch,
  clock = () => Date.now(),
} = {}) {
  let cached = null;

  return async function getAdminAccessToken(serviceAccountBinding) {
    const serviceAccountJson = await readServiceAccountValue(
      serviceAccountBinding,
    );
    const account = readServiceAccount(serviceAccountJson);
    // A key can be rotated without changing the service-account email. Do not
    // reuse the old credential's token after a secret update.
    const fingerprintSource =
      typeof serviceAccountJson === "string"
        ? serviceAccountJson
        : JSON.stringify(account);
    const fingerprint = bytesToBase64Url(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(fingerprintSource),
        ),
      ),
    );
    if (
      cached?.fingerprint === fingerprint &&
      cached.expiresAt > clock() + 60_000
    )
      return cached.token;

    const now = Math.floor(clock() / 1000);
    const assertionHeader = encodeJson({ alg: "RS256", typ: "JWT" });
    const assertionClaims = encodeJson({
      iss: account.client_email,
      scope: FIRESTORE_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: now,
      exp: now + 3600,
    });
    const unsigned = `${assertionHeader}.${assertionClaims}`;
    let signed;
    try {
      const key = await crypto.subtle.importKey(
        "pkcs8",
        pemToBytes(account.private_key),
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["sign"],
      );
      const signature = await crypto.subtle.sign(
        { name: "RSASSA-PKCS1-v1_5" },
        key,
        new TextEncoder().encode(unsigned),
      );
      signed = `${unsigned}.${bytesToBase64Url(new Uint8Array(signature))}`;
    } catch {
      throw new FirestoreServiceUnavailable(
        "the service-account private key could not sign a token",
      );
    }

    let response;
    try {
      response = await fetcher(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: signed,
        }),
        signal: AbortSignal.timeout(5_000),
      });
    } catch {
      throw new FirestoreServiceUnavailable(
        "the Google token endpoint could not be reached",
      );
    }
    if (!response.ok)
      throw new FirestoreServiceUnavailable(
        `the Google token endpoint answered ${response.status}`,
      );

    let tokenResponse;
    try {
      tokenResponse = await response.json();
    } catch {
      throw new FirestoreServiceUnavailable(
        "the Google token endpoint did not answer with JSON",
      );
    }
    if (
      typeof tokenResponse?.access_token !== "string" ||
      !tokenResponse.access_token
    )
      throw new FirestoreServiceUnavailable(
        "the Google token endpoint returned no access token",
      );
    const expiresIn = Number(tokenResponse.expires_in);
    const expiresAt =
      clock() +
      (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600) * 1000;
    cached = {
      fingerprint,
      token: tokenResponse.access_token,
      expiresAt,
    };
    return cached.token;
  };
}

function documentUrl(projectId, collection, id) {
  return `${FIRESTORE_API}/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`;
}

function requestLabel(url) {
  try {
    const parsed = new URL(String(url));
    return parsed.pathname
      .replace(/^\/v1\/projects\/[^/]+\//, "")
      .replace(/(\/documents\/[^/]+)\/[^/]+/, "$1/[redacted]");
  } catch {
    return "the Firestore request";
  }
}

async function authorizedJson(fetcher, url, token, options = {}) {
  try {
    return await fetcher(url, {
      ...options,
      headers: {
        ...(options.headers ?? {}),
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    throw new FirestoreServiceUnavailable(
      `${requestLabel(url)} could not be reached`,
    );
  }
}

export async function readCloudRestriction({
  projectId,
  userId,
  serviceAccountJson,
  fetcher = fetch,
  getAdminAccessToken = createFirebaseAdminTokenProvider({ fetcher }),
}) {
  if (!projectId || !userId)
    throw new FirestoreServiceUnavailable(
      "the Cloud security record has no account",
    );
  const token = await getAdminAccessToken(serviceAccountJson);
  const response = await authorizedJson(
    fetcher,
    documentUrl(projectId, "cloud_security_status", userId),
    token,
  );
  if (response.status === 404)
    return {
      restricted: false,
      exists: false,
      cloudAccess: null,
      warningStage: 0,
    };
  if (!response.ok)
    throw new FirestoreServiceUnavailable(
      `reading the Cloud security record answered ${response.status}`,
    );

  let document;
  try {
    document = await response.json();
  } catch {
    throw new FirestoreServiceUnavailable(
      "the Cloud security record was not JSON",
    );
  }
  const fields = document?.fields ?? {};
  const cloudAccess = fields.cloud_access?.booleanValue;
  return {
    restricted: cloudAccess !== true,
    exists: true,
    cloudAccess: cloudAccess === true,
    warningStage: 0,
  };
}

export async function writeCloudRestriction({
  projectId,
  userId,
  serviceAccountJson,
  verifiedEvents,
  clock = () => Date.now(),
  fetcher = fetch,
  getAdminAccessToken = createFirebaseAdminTokenProvider({ fetcher }),
}) {
  if (!projectId || !userId)
    throw new FirestoreServiceUnavailable(
      "the Cloud security record has no account",
    );
  const token = await getAdminAccessToken(serviceAccountJson);
  const path = documentUrl(projectId, "cloud_security_status", userId);
  const existing = await authorizedJson(fetcher, path, token);
  if (!existing.ok && existing.status !== 404)
    throw new FirestoreServiceUnavailable(
      `reading the Cloud security record answered ${existing.status}`,
    );

  const fields = {
    cloud_access: { booleanValue: false },
    status: { stringValue: "restricted" },
    reason: { stringValue: "repeated-early-roll-requests" },
    verified_events: {
      integerValue: String(
        Number.isSafeInteger(verifiedEvents) && verifiedEvents >= 0
          ? verifiedEvents
          : 0,
      ),
    },
    updated_at: { timestampValue: new Date(clock()).toISOString() },
  };
  const body = JSON.stringify({ fields });
  let response;
  if (existing.status === 404) {
    const createUrl = new URL(
      `${FIRESTORE_API}/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/cloud_security_status`,
    );
    createUrl.searchParams.set("documentId", userId);
    response = await authorizedJson(fetcher, createUrl, token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (response.status === 409) {
      response = await authorizedJson(fetcher, path, token, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body,
      });
    }
  } else {
    const updateUrl = new URL(path);
    for (const key of Object.keys(fields))
      updateUrl.searchParams.append("updateMask.fieldPaths", key);
    response = await authorizedJson(fetcher, updateUrl, token, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body,
    });
  }
  if (!response.ok)
    throw new FirestoreServiceUnavailable(
      `writing the Cloud security record answered ${response.status}`,
    );
  return true;
}

export async function readPlayerSave({
  projectId,
  userId,
  idToken,
  serviceAccountJson,
  fetcher = fetch,
  getAdminAccessToken = createFirebaseAdminTokenProvider({ fetcher }),
}) {
  if (!projectId || !userId)
    throw new FirestoreServiceUnavailable("the Cloud save has no owner");
  if (!idToken)
    throw new FirestoreServiceUnavailable(
      "the Cloud save was read without a sign-in token",
    );
  const url = documentUrl(projectId, "player_saves", userId);
  let response = await authorizedJson(fetcher, url, idToken);
  // The player's ID token is the honest way to read the save, and it works
  // whenever the deployed rules accept it. A refused read is not a missing
  // save: it usually means the rules were not republished or the sign-in is
  // too old. Reading the player's own document with the server credential
  // keeps Cloud rolls available instead of failing the whole feature, and it
  // can only ever return that one user's document.
  if (
    [401, 403].includes(response.status) &&
    serviceAccountJson &&
    typeof getAdminAccessToken === "function"
  ) {
    let adminToken = "";
    try {
      adminToken = await getAdminAccessToken(serviceAccountJson);
    } catch (error) {
      throw new FirestoreServiceUnavailable(
        `the player token was refused (${response.status}) and the service account could not replace it: ${error?.reason ?? error?.message ?? "unknown reason"}`,
      );
    }
    response = await authorizedJson(fetcher, url, adminToken);
  }
  if (response.status === 404) return null;
  if (!response.ok)
    throw new FirestoreServiceUnavailable(
      `reading the Cloud save answered ${response.status}`,
    );

  let document;
  try {
    document = await response.json();
  } catch {
    throw new FirestoreServiceUnavailable("the Cloud save was not JSON");
  }
  const packed = document?.fields?.save_data?.stringValue;
  if (typeof packed !== "string" || !packed)
    throw new FirestoreServiceUnavailable("the Cloud save has no save data");
  try {
    const raw = unpackVaultSave(packed);
    const progress = JSON.parse(raw);
    if (
      !progress ||
      typeof progress !== "object" ||
      Array.isArray(progress) ||
      typeof progress.profile?.id !== "string" ||
      !progress.profile.id
    )
      throw new Error("Invalid Cloud save.");
    return progress;
  } catch {
    throw new FirestoreServiceUnavailable(
      "the Cloud save could not be decoded",
    );
  }
}
