import {
  createFirebaseAdminTokenProvider,
  FirestoreServiceUnavailable,
  readCloudRestriction,
  readPlayerSave,
  writeCloudRestriction,
} from "./firestore-admin.js";
import {
  createFirebaseTokenVerifier,
  TokenVerificationUnavailable,
} from "./worker-firebase-auth.js";
import { authoritativeGamePlan } from "./game-session.js";

const STATUS_PATH = "/api/game/status";
const ROLL_PATH = "/api/game/roll";
const GAME_PREFIX = "/api/game/";
const MAX_BODY_BYTES = 512;

// Server-side diagnosis tags. They are logged by the Worker and never returned
// to the browser: the client only receives its support reference. Every tag
// names one binding or dependency, so a 503 in the logs always says what the
// deployment is actually missing instead of a generic configuration fault.
export const GAME_FAULTS = Object.freeze({
  project: "cloud-game-project-missing",
  secret: "cloud-game-service-account-missing",
  sessionBinding: "cloud-game-session-binding-missing",
  unauthenticated: "cloud-game-token-missing",
  config: "cloud-game-config-missing",
  token: "cloud-game-token-unavailable",
  session: "cloud-game-session-unavailable",
  restriction: "cloud-game-restriction-unavailable",
  save: "cloud-game-save-unavailable",
  plan: "cloud-game-plan-unavailable",
  roll: "cloud-game-roll-unavailable",
  dependency: "cloud-game-dependency-unavailable",
  route: "unknown-api-route",
});

// A coarse, non-sensitive class for the browser. It names the kind of failure
// (a deployment setting, the sign-in, a dependency) without the internal tag or
// any account detail, so a player can report something more useful than "it
// says 503" even when the Worker log is not open.
export const FAULT_HINTS = Object.freeze({
  deployment: "deployment",
  signIn: "sign-in",
  dependency: "dependency",
  save: "save",
});

const HINT_BY_FAULT = Object.freeze({
  [GAME_FAULTS.project]: FAULT_HINTS.deployment,
  [GAME_FAULTS.secret]: FAULT_HINTS.deployment,
  [GAME_FAULTS.sessionBinding]: FAULT_HINTS.deployment,
  [GAME_FAULTS.config]: FAULT_HINTS.deployment,
  [GAME_FAULTS.token]: FAULT_HINTS.dependency,
  [GAME_FAULTS.session]: FAULT_HINTS.dependency,
  [GAME_FAULTS.restriction]: FAULT_HINTS.dependency,
  [GAME_FAULTS.roll]: FAULT_HINTS.dependency,
  [GAME_FAULTS.save]: FAULT_HINTS.save,
  [GAME_FAULTS.dependency]: FAULT_HINTS.deployment,
});

// Every binding the Cloud-roll path needs, in one place, so the deployment
// checklist and the Worker cannot drift apart.
export const GAME_BINDINGS = Object.freeze({
  projectId: "FIREBASE_PROJECT_ID",
  serviceAccount: "FIREBASE_SERVICE_ACCOUNT_JSON",
  sessions: "GAME_SESSIONS",
});

// A missing binding is a deployment fault, not a player fault. It is reported
// with the binding name and its own setup step so the cause is visible before
// anyone looks at a save or a cooldown.
export function gameConfigProblem(env = {}) {
  if (!String(env[GAME_BINDINGS.projectId] ?? "").trim())
    return {
      fault: GAME_FAULTS.project,
      detail: `${GAME_BINDINGS.projectId} is not set for this Worker`,
      setup: "Add FIREBASE_PROJECT_ID to the vars in wrangler.jsonc.",
    };
  if (!env[GAME_BINDINGS.serviceAccount])
    return {
      fault: GAME_FAULTS.secret,
      detail: `${GAME_BINDINGS.serviceAccount} is not set for this Worker`,
      setup: "npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON",
    };
  const sessions = env[GAME_BINDINGS.sessions];
  if (
    !sessions ||
    typeof sessions.idFromName !== "function" ||
    typeof sessions.get !== "function"
  )
    return {
      fault: GAME_FAULTS.sessionBinding,
      detail: `${GAME_BINDINGS.sessions} is not bound to this Worker`,
      setup:
        "Deploy with the Durable Object binding and the v1 migration in wrangler.jsonc.",
    };
  return null;
}

export function isGamePath(pathname) {
  return typeof pathname === "string" && pathname.startsWith(GAME_PREFIX);
}

// A secret can be present and still be unusable: pasted as a whole JSON file,
// wrapped in quotes, truncated, or carrying a key that Firebase rotated away.
// Only a local, credential-free reading can say that without reaching Google,
// so the anonymous status route can name the exact problem instead of leaving a
// generic "dependency" hint. Nothing here is ever returned to the browser: the
// full diagnosis is written to the Worker log beside the fault tag.
export function diagnoseServiceAccount(value) {
  if (typeof value !== "string" || !value.trim())
    return {
      problem: "empty",
      reason: "FIREBASE_SERVICE_ACCOUNT_JSON is empty",
    };
  // A Wrangler secret is JSON.stringify'd by the deploy tool: the quotes and
  // escapes of the key file are literal characters until they are unwrapped.
  let text = value.trim().replace(/^\uFEFF/, "");
  let wrapped = 0;
  while (typeof text === "string" && wrapped < 3) {
    const trimmed = text.trim();
    if (!(trimmed.startsWith('"') && trimmed.endsWith('"'))) break;
    try {
      const unwrapped = JSON.parse(trimmed);
      if (typeof unwrapped !== "string") break;
      text = unwrapped;
      wrapped += 1;
    } catch {
      break;
    }
  }
  const attempts = [text];
  const quoted =
    text.length > 1 &&
    (text.startsWith('"') || text.startsWith("'") || text.startsWith("`")) &&
    text.endsWith(text[0]);
  if (quoted)
    attempts.push(
      text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\"),
    );
  let parsed = null;
  for (const attempt of attempts) {
    try {
      parsed = JSON.parse(attempt);
    } catch {
      continue;
    }
    // A secret pasted through a JSON-aware panel can arrive as a string, even
    // twice, that still contains the key file. One more reading saves the
    // deployment instead of sending the player to a retry that cannot work.
    for (let depth = 0; typeof parsed === "string" && depth < 2; depth += 1) {
      try {
        parsed = JSON.parse(parsed.trim().replace(/^\uFEFF/, ""));
      } catch {
        return {
          problem: "not-json",
          reason:
            "FIREBASE_SERVICE_ACCOUNT_JSON is a quoted string that is not service-account JSON",
        };
      }
    }
    break;
  }
  if (!parsed)
    return {
      problem: "not-json",
      reason: "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON",
    };
  if (typeof parsed !== "object" || Array.isArray(parsed))
    return {
      problem: "not-object",
      reason: "FIREBASE_SERVICE_ACCOUNT_JSON is not an object",
    };
  return { problem: "", reason: "", account: parsed };
}

// The format is checked without the private-key body: a key that is present
// but wrong is named by the signing step in the Worker log, while a key that is
// missing or cut in half is a paste problem the deployment can fix here. The
// project is optional because a key file without it still signs; the Worker has
// FIREBASE_PROJECT_ID for the database it reads.
export function serviceAccountProblem(value, { strict = false } = {}) {
  const read = diagnoseServiceAccount(value);
  if (read.problem) return read.problem;
  const account = read.account;
  if (
    account.type !== "service_account" ||
    typeof account.client_email !== "string" ||
    !account.client_email.includes("@") ||
    typeof account.private_key !== "string" ||
    !account.private_key.trim()
  )
    return "not-a-service-account";
  if (
    strict &&
    (typeof account.project_id !== "string" || !account.project_id.trim())
  )
    return "not-a-service-account";
  return "";
}

// Checked on the anonymous status route only. The route proves, on every
// request and with no stored flag, that the deployment can sign its Google
// requests and reach the token endpoint. When the service account cannot sign,
// the check stops there (the token endpoint would only repeat the failure), so
// a free plan is not charged for a request that cannot succeed. A full roll
// still validates the save read, the Durable Object and Firestore itself.
export async function checkCloudDependencies({
  serviceAccountJson,
  projectId,
  fetcher = fetch,
  getAdminAccessToken,
}) {
  // An anonymous probe is answered with 401 and never reaches Firestore. A key
  // without project_id can still prove the deployment can sign, so the probe
  // accepts it; a real Cloud save read fails on its own if it cannot.
  const problem = serviceAccountProblem(serviceAccountJson, { strict: false });
  if (problem)
    return { ok: false, setupIssue: "service-account-missing", problem };
  try {
    await getAdminAccessToken(serviceAccountJson);
  } catch (error) {
    const reason = String(error?.reason ?? error?.message ?? "");
    if (
      /private key|not a service-account|not valid JSON|not JSON|empty/i.test(
        reason,
      )
    )
      return {
        ok: false,
        setupIssue: "service-account-missing",
        problem: "signing",
        reason,
      };
    return {
      ok: false,
      setupIssue: "token-unavailable",
      problem: "token",
      reason,
    };
  }
  let response;
  try {
    response = await fetcher(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}`,
      {
        headers: {
          Authorization: `Bearer ${await getAdminAccessToken(serviceAccountJson)}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(5_000),
      },
    );
  } catch (error) {
    return {
      ok: false,
      setupIssue: "firestore-unreachable",
      problem: "firestore",
      reason: String(error?.message ?? error),
    };
  }
  if (!response.ok)
    return {
      ok: false,
      setupIssue: "firestore-unreachable",
      problem: "firestore",
      reason: `Firestore answered ${response.status}`,
    };
  return { ok: true };
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// The browser keeps its single support reference; the fault tag only reaches
// the Worker log, where it names which dependency actually failed.
export function logCloudFault(fault, detail = "", setup = "") {
  try {
    console.error(
      `[RNGdle Worker] Cloud roll verification unavailable: ${fault}${detail ? ` (${detail})` : ""}.${setup ? ` Fix: ${setup}` : ""}`,
    );
  } catch {}
}

// Server logs keep one readable line per known dependency instead of a bare
// "something failed", which is what made earlier 503 reports unusable.
export function describeFailure(error) {
  if (!error) return "no error was reported";
  const name =
    typeof error.name === "string" && error.name !== "Error"
      ? `${error.name}: `
      : "";
  const message =
    typeof error.message === "string" && error.message
      ? error.message
      : String(error);
  return `${name}${message}`.slice(0, 300);
}

export function serviceUnavailable(fault, detail = "", setup = "") {
  logCloudFault(fault, detail, setup);
  const setupIssue = {
    [GAME_FAULTS.project]: "project-id-missing",
    [GAME_FAULTS.secret]: "service-account-missing",
    [GAME_FAULTS.sessionBinding]: "game-session-binding-missing",
  }[fault];
  return jsonResponse(503, {
    ok: false,
    code: "game-security-unavailable",
    hint: HINT_BY_FAULT[fault] ?? FAULT_HINTS.dependency,
    ...(setupIssue ? { setupIssue } : {}),
    message:
      "Cloud rolls cannot be verified right now. Your saved progress is safe; try again later or continue locally.",
  });
}

async function readBoundedBody(request) {
  const declaredLength = Number(request.headers.get("Content-Length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function bearerToken(request) {
  const value = request.headers.get("Authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9._~-]{1,16384})$/i.exec(value);
  return match?.[1] ?? "";
}

function validIdentifier(value) {
  return (
    typeof value === "string" &&
    value.length >= 8 &&
    value.length <= 128 &&
    /^[A-Za-z0-9._:-]+$/.test(value)
  );
}

function requestOriginAllowed(request, url, method) {
  const statusNavigation =
    method === "GET" &&
    url.pathname === STATUS_PATH &&
    !url.search &&
    !request.headers.has("Authorization") &&
    request.headers.get("Sec-Fetch-Mode") === "navigate" &&
    request.headers.get("Sec-Fetch-Dest") === "document";
  if (statusNavigation) return true;
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return false;
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return false;
  return method !== "POST" || origin === url.origin;
}

async function sessionFor(namespace, userId) {
  if (
    !namespace ||
    typeof namespace.idFromName !== "function" ||
    typeof namespace.get !== "function"
  )
    throw new FirestoreServiceUnavailable(
      "the GAME_SESSIONS Durable Object binding is missing",
    );
  const id = namespace.idFromName(userId);
  const stub = namespace.get(id);
  const response = await stub.fetch(
    new Request("https://game-session.internal/status", { method: "GET" }),
  );
  if (!response.ok)
    throw new FirestoreServiceUnavailable(
      `the Durable Object answered ${response.status} to its status request`,
    );
  let status;
  try {
    status = await response.json();
  } catch {
    throw new FirestoreServiceUnavailable(
      "the Durable Object status was not JSON",
    );
  }
  if (!status?.security || typeof status.security.status !== "string")
    throw new FirestoreServiceUnavailable();
  return { stub, status };
}

async function confirmDurableRestriction(stub) {
  const response = await stub.fetch(
    new Request("https://game-session.internal/confirm-restriction", {
      method: "POST",
    }),
  );
  if (!response.ok) throw new FirestoreServiceUnavailable();
  try {
    return await response.json();
  } catch {
    throw new FirestoreServiceUnavailable();
  }
}

async function clearDurableRestriction(stub) {
  const response = await stub.fetch(
    new Request("https://game-session.internal/clear-restriction", {
      method: "POST",
    }),
  );
  if (!response.ok) throw new FirestoreServiceUnavailable();
  try {
    return await response.json();
  } catch {
    throw new FirestoreServiceUnavailable();
  }
}

export function createGameEndpoint({
  fetcher = fetch,
  clock = () => Date.now(),
  verifyToken = createFirebaseTokenVerifier({ fetcher, clock }),
  getAdminAccessToken = createFirebaseAdminTokenProvider({ fetcher, clock }),
} = {}) {
  return async function gameEndpoint(request, env = {}) {
    const url = new URL(request.url);
    if (![STATUS_PATH, ROLL_PATH].includes(url.pathname))
      return jsonResponse(404, { ok: false, code: "not-found" });
    const isStatus = url.pathname === STATUS_PATH;
    if (request.method !== (isStatus ? "GET" : "POST"))
      return jsonResponse(405, { ok: false, code: "method-not-allowed" });
    if (!requestOriginAllowed(request, url, request.method))
      return jsonResponse(403, { ok: false, code: "origin-not-allowed" });

    let input = null;
    if (!isStatus) {
      const contentType = request.headers
        .get("Content-Type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();
      if (contentType !== "application/json")
        return jsonResponse(415, { ok: false, code: "unsupported-request" });
      let body;
      try {
        body = await readBoundedBody(request);
      } catch {
        return jsonResponse(400, { ok: false, code: "invalid-request" });
      }
      if (body === null)
        return jsonResponse(413, { ok: false, code: "request-too-large" });
      try {
        input = JSON.parse(body);
      } catch {
        return jsonResponse(400, { ok: false, code: "invalid-request" });
      }
      if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input) ||
        Object.keys(input).some(
          (key) => !["requestId", "deviceId", "profileId"].includes(key),
        ) ||
        !validIdentifier(input.requestId) ||
        !validIdentifier(input.deviceId) ||
        typeof input.profileId !== "string" ||
        input.profileId.length < 1 ||
        input.profileId.length > 128
      )
        return jsonResponse(400, { ok: false, code: "invalid-request" });
    }

    const projectId = String(env.FIREBASE_PROJECT_ID ?? "").trim();
    const token = bearerToken(request);
    // The deployment check runs before the token check: a Worker that was never
    // given its secret cannot verify anything, and reporting "sign in again"
    // for it would send the player after a cause that is not theirs.
    const problem = gameConfigProblem(env);
    if (problem)
      return serviceUnavailable(problem.fault, problem.detail, problem.setup);
    // The anonymous status probe is a deployment diagnostic: it proves that the
    // route, the bindings and the Google credentials work without asking a
    // signed-in player for anything. The client uses it (with `checkSave=1`) as
    // its recovery probe, so a store check never reads an account without a
    // token. The answer leaks nothing: it names a setup step, not a credential.
    if (isStatus && !token) {
      const checkSave = url.searchParams.get("checkSave") === "1";
      const check = await checkCloudDependencies({
        serviceAccountJson: env.FIREBASE_SERVICE_ACCOUNT_JSON,
        projectId,
        fetcher,
        getAdminAccessToken,
      });
      if (!check.ok) {
        logCloudFault(
          GAME_FAULTS.dependency,
          `the deployment self-check failed: ${check.reason ?? check.problem ?? "unknown reason"}`,
          check.setupIssue === "service-account-missing"
            ? `${GAME_BINDINGS.serviceAccount} must hold the service-account JSON (type, client_email, private_key and project_id) for the deployed project.`
            : check.setupIssue === "token-unavailable"
              ? "Check the service-account key in Google Cloud: it may be disabled, deleted or missing the token-creation permission."
              : "Check that the service account can reach Firestore in the deployed project.",
        );
        return jsonResponse(503, {
          ok: false,
          code: "game-security-unavailable",
          hint: FAULT_HINTS.deployment,
          setupIssue: check.setupIssue,
          message:
            "Cloud rolls cannot be verified right now. Your saved progress is safe; try again later or continue locally.",
        });
      }
      return jsonResponse(401, {
        ok: false,
        code: "sign-in-required",
        storeChecked: true,
        ...(checkSave ? { saveChecked: false } : {}),
        message: "Sign in again before rolling with a Cloud profile.",
      });
    }
    if (!token)
      return jsonResponse(401, {
        ok: false,
        code: "sign-in-required",
        message: "Sign in again before rolling with a Cloud profile.",
      });

    let claims;
    try {
      claims = await verifyToken(token, projectId);
    } catch (error) {
      return serviceUnavailable(
        GAME_FAULTS.token,
        error instanceof TokenVerificationUnavailable
          ? "the Firebase signing keys could not be loaded"
          : "verifying the Firebase sign-in failed unexpectedly",
      );
    }
    if (!claims?.sub)
      return jsonResponse(401, {
        ok: false,
        code: "sign-in-required",
        message: "Sign in again before rolling with a Cloud profile.",
      });

    let session;
    let cloudRestriction;
    try {
      [session, cloudRestriction] = await Promise.all([
        sessionFor(env.GAME_SESSIONS, claims.sub).catch((error) => {
          throw { fault: GAME_FAULTS.session, error };
        }),
        readCloudRestriction({
          projectId,
          userId: claims.sub,
          serviceAccountJson: env.FIREBASE_SERVICE_ACCOUNT_JSON,
          fetcher,
          getAdminAccessToken,
        }).catch((error) => {
          throw { fault: GAME_FAULTS.restriction, error };
        }),
      ]);
    } catch (failure) {
      return serviceUnavailable(failure.fault, describeFailure(failure.error));
    }

    if (
      cloudRestriction.cloudAccess === true &&
      ["pending", "restricted"].includes(session.status.security.status)
    ) {
      try {
        const cleared = await clearDurableRestriction(session.stub);
        session.status = {
          ...session.status,
          security: cleared.security,
          verifiedEvents: 0,
          verifiedAttempts: 0,
        };
      } catch (error) {
        return serviceUnavailable(
          GAME_FAULTS.restriction,
          describeFailure(error),
        );
      }
    }

    if (cloudRestriction.restricted) {
      let confirmed = { security: session.status.security };
      if (session.status.security.status !== "restricted")
        try {
          confirmed = await confirmDurableRestriction(session.stub);
        } catch (error) {
          return serviceUnavailable(
            GAME_FAULTS.restriction,
            describeFailure(error),
          );
        }
      return jsonResponse(403, {
        ok: false,
        code: "cloud-restricted",
        security: confirmed.security,
      });
    }
    if (session.status.security.status === "restricted") {
      try {
        await writeCloudRestriction({
          projectId,
          userId: claims.sub,
          serviceAccountJson: env.FIREBASE_SERVICE_ACCOUNT_JSON,
          verifiedEvents: session.status.verifiedEvents,
          clock,
          fetcher,
          getAdminAccessToken,
        });
      } catch (error) {
        return serviceUnavailable(
          GAME_FAULTS.restriction,
          describeFailure(error),
        );
      }
      return jsonResponse(403, {
        ok: false,
        code: "cloud-restricted",
        security: session.status.security,
      });
    }

    const checkSave = isStatus && url.searchParams.get("checkSave") === "1";
    if (isStatus && !checkSave)
      return jsonResponse(200, {
        ok: true,
        security: session.status.security,
      });

    let savedProgress;
    try {
      savedProgress = await readPlayerSave({
        projectId,
        userId: claims.sub,
        idToken: token,
        serviceAccountJson: env.FIREBASE_SERVICE_ACCOUNT_JSON,
        fetcher,
        getAdminAccessToken,
      });
    } catch (error) {
      logCloudFault(
        GAME_FAULTS.save,
        `the Player save could not be read: ${describeFailure(error)}`,
      );
      return jsonResponse(503, {
        ok: false,
        code: "cloud-save-unavailable",
        hint: FAULT_HINTS.save,
        message:
          "Your Cloud save could not be checked, so no roll was issued. Your saved progress is safe; try again later.",
      });
    }
    if (isStatus)
      return jsonResponse(200, {
        ok: true,
        security: session.status.security,
        saveChecked: true,
      });
    if (!savedProgress)
      return jsonResponse(409, {
        ok: false,
        code: "cloud-save-not-ready",
        message:
          "Your Cloud save is not ready for a server roll yet. Wait for the first backup to finish, then try again.",
      });
    if (input.profileId !== savedProgress.profile?.id)
      return jsonResponse(409, {
        ok: false,
        code: "cloud-profile-changed",
        message:
          "The Cloud profile changed since this device last synced. Reload after its save finishes syncing, then try again.",
      });

    let plan;
    try {
      plan = authoritativeGamePlan(savedProgress);
    } catch (error) {
      logCloudFault(
        GAME_FAULTS.plan,
        `the Cloud save could not form a roll plan: ${describeFailure(error)}`,
      );
      return jsonResponse(409, {
        ok: false,
        code: "cloud-save-not-ready",
        message:
          "The Cloud save is still syncing. No roll was issued; try again in a moment.",
      });
    }

    let rollResponse;
    try {
      rollResponse = await session.stub.fetch(
        new Request("https://game-session.internal/roll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestId: input.requestId,
            deviceId: input.deviceId,
            plan,
          }),
        }),
      );
    } catch (error) {
      return serviceUnavailable(
        GAME_FAULTS.session,
        `the Durable Object did not answer: ${describeFailure(error)}`,
      );
    }
    let result;
    try {
      result = await rollResponse.json();
    } catch (error) {
      return serviceUnavailable(
        GAME_FAULTS.session,
        `the Durable Object answered ${rollResponse.status} without JSON: ${describeFailure(error)}`,
      );
    }

    if (result.restrictionRequired) {
      try {
        await writeCloudRestriction({
          projectId,
          userId: claims.sub,
          serviceAccountJson: env.FIREBASE_SERVICE_ACCOUNT_JSON,
          verifiedEvents: result.verifiedEvents,
          clock,
          fetcher,
          getAdminAccessToken,
        });
        const confirmed = await confirmDurableRestriction(session.stub);
        return jsonResponse(403, {
          ok: false,
          code: "cloud-restricted",
          security: confirmed.security,
        });
      } catch (error) {
        return serviceUnavailable(GAME_FAULTS.roll, describeFailure(error));
      }
    }

    return jsonResponse(rollResponse.status, result);
  };
}
