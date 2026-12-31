import {
  createFirebaseTokenVerifier,
  TokenVerificationUnavailable,
} from "./worker-firebase-auth.js";

const STATUS_PATH = "/api/discord/status";
const SHARE_PATH = "/api/discord/share";
const OAUTH_STATUS_PATH = "/api/discord/oauth/status";
const OAUTH_START_PATH = "/api/discord/oauth/start";
const OAUTH_CALLBACK_PATH = "/api/discord/oauth/callback";
const MAX_BODY_BYTES = 1024;
const COOLDOWN_MS = 30_000;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d{16,22}\/[A-Za-z0-9_-]{40,120}(?:\?thread_id=\d{16,22})?$/;
const DISCORD_ID_RE = /^\d{16,22}$/;
const HANDLE_RE = /^[a-z0-9._]{2,32}$/i;

const TIER_META = Object.freeze({
  trash: Object.freeze({ label: "Trash", color: 0x64748b }),
  common: Object.freeze({ label: "Common", color: 0x94a3b8 }),
  uncommon: Object.freeze({ label: "Uncommon", color: 0x22c55e }),
  rare: Object.freeze({ label: "Rare", color: 0x3b82f6 }),
  epic: Object.freeze({ label: "Epic", color: 0xa855f7 }),
  anomaly: Object.freeze({ label: "Anomaly", color: 0xec4899 }),
  mythic: Object.freeze({ label: "Mythic", color: 0xf59e0b }),
  godly: Object.freeze({ label: "Godly", color: 0xef4444 }),
});

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

export function isDiscordPath(pathname) {
  return (
    pathname === STATUS_PATH ||
    pathname === SHARE_PATH ||
    pathname === OAUTH_STATUS_PATH ||
    pathname === OAUTH_START_PATH ||
    pathname === OAUTH_CALLBACK_PATH
  );
}

export function isValidDiscordWebhookUrl(raw) {
  return typeof raw === "string" && DISCORD_WEBHOOK_RE.test(raw.trim());
}

export function isDiscordOAuthConfigured(env = {}) {
  const clientId = String(env.DISCORD_CLIENT_ID ?? "").trim();
  const clientSecret = String(env.DISCORD_CLIENT_SECRET ?? "").trim();
  const stateSecret = String(env.DISCORD_OAUTH_STATE_SECRET ?? "").trim();
  return (
    DISCORD_ID_RE.test(clientId) &&
    clientSecret.length >= 16 &&
    stateSecret.length >= 16
  );
}

function toBase64UrlBytes(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64UrlBytes(str) {
  if (typeof str !== "string" || !/^[A-Za-z0-9_-]+$/.test(str)) return null;
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = (4 - (padded.length % 4)) % 4;
  try {
    const binary = atob(padded + "=".repeat(pad));
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacSignBytes(payloadText, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payloadText));
  return new Uint8Array(sig);
}

async function signStatePayload(payloadJson, secret) {
  const payloadToken = toBase64UrlBytes(new TextEncoder().encode(payloadJson));
  const sigBytes = await hmacSignBytes(payloadToken, secret);
  return `${payloadToken}.${toBase64UrlBytes(sigBytes)}`;
}

async function verifyStateToken(stateToken, secret, now) {
  if (typeof stateToken !== "string" || !secret) return null;
  const dot = stateToken.indexOf(".");
  if (dot <= 0 || dot !== stateToken.lastIndexOf(".")) return null;
  const payloadToken = stateToken.slice(0, dot);
  const sigToken = stateToken.slice(dot + 1);
  const sigBytes = fromBase64UrlBytes(sigToken);
  if (!sigBytes || sigBytes.length !== 32) return null;
  const expected = await hmacSignBytes(payloadToken, secret);
  if (expected.length !== sigBytes.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected[i] ^ sigBytes[i];
  }
  if (diff !== 0) return null;
  const payloadBytes = fromBase64UrlBytes(payloadToken);
  if (!payloadBytes) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (
      !parsed ||
      typeof parsed.uid !== "string" ||
      !parsed.uid ||
      typeof parsed.nonce !== "string" ||
      parsed.nonce.length < 16 ||
      !Number.isSafeInteger(parsed.exp) ||
      parsed.exp < now
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (typeof cookieHeader !== "string" || !cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) out[key] = val;
  }
  return out;
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function popupCallbackHtml(payload, origin) {
  const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
  const safeOrigin = JSON.stringify(String(origin ?? "*")).replace(
    /</g,
    "\\u003c",
  );
  const title = payload.ok
    ? "Discord account verified"
    : "Discord verification could not finish";
  const detail = payload.ok
    ? `Verified as @${escapeHtml(payload.handle)}. You can return to RNGdle Infinite.`
    : escapeHtml(payload.error || "Please close this window and try again.");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,-apple-system,sans-serif;background:#0f1117;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}.card{max-width:380px;padding:24px;border-radius:14px;background:#161923;border:1px solid rgba(255,255,255,.1)}h1{font-size:18px;margin:0 0 8px}p{font-size:14px;color:#cbd5e1;margin:0}</style></head><body><div class="card"><h1>${title}</h1><p>${detail}</p></div><script>(function(){var data=${safeJson};var target=${safeOrigin};try{if(window.opener&&!window.opener.closed){window.opener.postMessage(data,target);}}catch(e){}setTimeout(function(){try{window.close();}catch(e){}},350);})();</script></body></html>`;
}

function bearerToken(request) {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match ? match[1] : "";
}

function sameOriginAllowed(request, url) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === url.origin;
  } catch {
    return false;
  }
}

async function readBoundedText(request, limit = MAX_BODY_BYTES) {
  const length = Number(request.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(length) && length > limit) return null;
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > limit) return null;
  return text;
}

function cleanPlain(value, maxLen) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[`@<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function buildDiscordEmbedPayload(input) {
  const tierKey = String(input.tier ?? "").toLowerCase();
  const meta = TIER_META[tierKey] ?? TIER_META.common;
  const username = cleanPlain(input.username, 24) || "Player";
  const handle =
    typeof input.discordHandle === "string" &&
    HANDLE_RE.test(input.discordHandle.trim())
      ? input.discordHandle.trim().toLowerCase()
      : "";
  const numberText = input.number.toLocaleString("en-US");
  const epText = `+${Math.round(input.totalEP).toLocaleString("en-US")} EP`;
  const note = cleanPlain(input.note, 120);
  const fields = [
    { name: "Rarity", value: meta.label, inline: true },
    { name: "EP earned", value: epText, inline: true },
  ];
  if (input.badgeCount > 0) {
    fields.push({
      name: "Badges",
      value: String(input.badgeCount),
      inline: true,
    });
  }
  const embed = {
    title: `${username} rolled ${numberText}`,
    color: meta.color,
    fields,
    footer: {
      text: handle ? `RNGdle Infinite · Discord @${handle}` : "RNGdle Infinite",
    },
    ...(Number.isSafeInteger(input.rolledAt) && input.rolledAt > 0
      ? { timestamp: new Date(input.rolledAt).toISOString() }
      : {}),
    ...(note ? { description: note } : {}),
  };
  return {
    username: "RNGdle Infinite",
    allowed_mentions: { parse: [] },
    embeds: [embed],
  };
}

export function createDiscordEndpoint({
  fetcher = (...args) => fetch(...args),
  clock = () => Date.now(),
  verifyToken = createFirebaseTokenVerifier({ fetcher, clock }),
  cooldownMs = COOLDOWN_MS,
} = {}) {
  const lastPostByUid = new Map();

  return async function handleDiscordRequest(request, env = {}) {
    const url = new URL(request.url);
    const webhookUrl = String(env.DISCORD_WEBHOOK_URL ?? "").trim();
    const configured = isValidDiscordWebhookUrl(webhookUrl);
    const oauthConfigured = isDiscordOAuthConfigured(env);

    if (url.pathname === STATUS_PATH) {
      if (request.method !== "GET") {
        return jsonResponse(405, { ok: false, code: "method-not-allowed" });
      }
      return jsonResponse(200, { ok: true, configured });
    }

    if (url.pathname === OAUTH_STATUS_PATH) {
      if (request.method !== "GET") {
        return jsonResponse(405, { ok: false, code: "method-not-allowed" });
      }
      return jsonResponse(200, {
        ok: true,
        configured,
        oauthConfigured,
      });
    }

    if (url.pathname === OAUTH_START_PATH) {
      if (request.method !== "POST") {
        return jsonResponse(405, { ok: false, code: "method-not-allowed" });
      }
      if (!sameOriginAllowed(request, url)) {
        return jsonResponse(403, { ok: false, code: "origin-not-allowed" });
      }
      if (!oauthConfigured) {
        return jsonResponse(503, {
          ok: false,
          code: "oauth-not-configured",
          error:
            "Verified Discord linking is not configured on this server yet.",
        });
      }
      const token = bearerToken(request);
      if (!token) {
        return jsonResponse(401, {
          ok: false,
          code: "sign-in-required",
          error: "Sign in to link a Discord account.",
        });
      }
      const projectId = String(env.FIREBASE_PROJECT_ID ?? "").trim();
      if (!projectId) {
        return jsonResponse(503, { ok: false, code: "auth-unavailable" });
      }
      let claims;
      try {
        claims = await verifyToken(token, projectId);
      } catch (error) {
        if (error instanceof TokenVerificationUnavailable) {
          return jsonResponse(503, { ok: false, code: "auth-unavailable" });
        }
        return jsonResponse(401, { ok: false, code: "invalid-token" });
      }
      const uid = claims?.uid || claims?.sub || "";
      if (!uid) {
        return jsonResponse(401, { ok: false, code: "invalid-token" });
      }
      const nonceBytes = new Uint8Array(16);
      crypto.getRandomValues(nonceBytes);
      const nonce = toBase64UrlBytes(nonceBytes);
      const now = clock();
      const stateSecret = String(env.DISCORD_OAUTH_STATE_SECRET ?? "").trim();
      const state = await signStatePayload(
        JSON.stringify({ uid, nonce, exp: now + OAUTH_STATE_TTL_MS }),
        stateSecret,
      );
      const redirectUri =
        String(env.DISCORD_REDIRECT_URI ?? "").trim() ||
        new URL(OAUTH_CALLBACK_PATH, url.origin).href;
      const authUrl = new URL("https://discord.com/oauth2/authorize");
      authUrl.searchParams.set(
        "client_id",
        String(env.DISCORD_CLIENT_ID).trim(),
      );
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("scope", "identify");
      authUrl.searchParams.set("prompt", "consent");
      authUrl.searchParams.set("state", state);
      const secureCookie = url.protocol === "https:" ? "; Secure" : "";
      return jsonResponse(
        200,
        { ok: true, authorizeUrl: authUrl.href },
        {
          "Set-Cookie": `rngdle_discord_nonce=${nonce}; Path=/api/discord/oauth; Max-Age=600; HttpOnly; SameSite=Lax${secureCookie}`,
        },
      );
    }

    if (url.pathname === OAUTH_CALLBACK_PATH) {
      if (request.method !== "GET") {
        return jsonResponse(405, { ok: false, code: "method-not-allowed" });
      }
      const secureCookie = url.protocol === "https:" ? "; Secure" : "";
      const clearCookie = `rngdle_discord_nonce=; Path=/api/discord/oauth; Max-Age=0; HttpOnly; SameSite=Lax${secureCookie}`;
      const htmlReply = (status, payload) =>
        new Response(popupCallbackHtml(payload, url.origin), {
          status,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Set-Cookie": clearCookie,
          },
        });
      if (!oauthConfigured) {
        return htmlReply(503, {
          type: "rngdle-discord-oauth",
          ok: false,
          error: "Verified Discord linking is not configured on this server.",
        });
      }
      const oauthError = url.searchParams.get("error");
      if (oauthError) {
        return htmlReply(400, {
          type: "rngdle-discord-oauth",
          ok: false,
          error: "Discord authorization was cancelled.",
        });
      }
      const code = String(url.searchParams.get("code") ?? "").trim();
      const stateToken = String(url.searchParams.get("state") ?? "").trim();
      const cookies = parseCookies(request.headers.get("Cookie") ?? "");
      const stateSecret = String(env.DISCORD_OAUTH_STATE_SECRET ?? "").trim();
      const verifiedState = await verifyStateToken(
        stateToken,
        stateSecret,
        clock(),
      );
      if (
        !code ||
        !verifiedState ||
        !cookies.rngdle_discord_nonce ||
        cookies.rngdle_discord_nonce !== verifiedState.nonce
      ) {
        return htmlReply(400, {
          type: "rngdle-discord-oauth",
          ok: false,
          error:
            "Discord authorization expired or did not match this browser session.",
        });
      }
      const redirectUri =
        String(env.DISCORD_REDIRECT_URI ?? "").trim() ||
        new URL(OAUTH_CALLBACK_PATH, url.origin).href;
      const form = new URLSearchParams({
        client_id: String(env.DISCORD_CLIENT_ID).trim(),
        client_secret: String(env.DISCORD_CLIENT_SECRET).trim(),
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      });
      try {
        const tokenResp = await fetcher(
          "https://discord.com/api/v10/oauth2/token",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: form.toString(),
          },
        );
        if (!tokenResp?.ok) {
          return htmlReply(502, {
            type: "rngdle-discord-oauth",
            ok: false,
            error: "Discord rejected the authorization code.",
          });
        }
        const tokenJson = await tokenResp.json();
        const accessToken = String(tokenJson?.access_token ?? "").trim();
        if (!accessToken) {
          return htmlReply(502, {
            type: "rngdle-discord-oauth",
            ok: false,
            error: "Discord did not return an access token.",
          });
        }
        const meResp = await fetcher("https://discord.com/api/v10/users/@me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!meResp?.ok) {
          return htmlReply(502, {
            type: "rngdle-discord-oauth",
            ok: false,
            error: "Could not read your Discord profile.",
          });
        }
        const me = await meResp.json();
        const rawUsername = String(me?.username ?? "")
          .trim()
          .toLowerCase();
        if (!HANDLE_RE.test(rawUsername)) {
          return htmlReply(400, {
            type: "rngdle-discord-oauth",
            ok: false,
            error: "Your Discord username could not be validated.",
          });
        }
        return htmlReply(200, {
          type: "rngdle-discord-oauth",
          ok: true,
          uid: verifiedState.uid,
          handle: rawUsername,
          discordId: DISCORD_ID_RE.test(String(me?.id ?? ""))
            ? String(me.id)
            : "",
          verified: true,
        });
      } catch {
        return htmlReply(502, {
          type: "rngdle-discord-oauth",
          ok: false,
          error: "Could not reach Discord right now.",
        });
      }
    }

    if (url.pathname !== SHARE_PATH) {
      return jsonResponse(404, { ok: false, code: "not-found" });
    }
    if (request.method !== "POST") {
      return jsonResponse(405, { ok: false, code: "method-not-allowed" });
    }
    if (!sameOriginAllowed(request, url)) {
      return jsonResponse(403, { ok: false, code: "origin-not-allowed" });
    }
    if (!configured) {
      return jsonResponse(503, {
        ok: false,
        code: "webhook-not-configured",
        error: "Discord roll sharing is not configured on this server yet.",
      });
    }

    const contentType = request.headers
      .get("Content-Type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    if (contentType !== "application/json") {
      return jsonResponse(415, { ok: false, code: "unsupported-request" });
    }

    const token = bearerToken(request);
    if (!token) {
      return jsonResponse(401, {
        ok: false,
        code: "sign-in-required",
        error: "Sign in to share rolls directly to Discord.",
      });
    }

    const projectId = String(env.FIREBASE_PROJECT_ID ?? "").trim();
    if (!projectId) {
      return jsonResponse(503, { ok: false, code: "auth-unavailable" });
    }

    let claims;
    try {
      claims = await verifyToken(token, projectId);
    } catch (error) {
      if (error instanceof TokenVerificationUnavailable) {
        return jsonResponse(503, { ok: false, code: "auth-unavailable" });
      }
      return jsonResponse(401, { ok: false, code: "invalid-token" });
    }

    const uid = claims?.uid || claims?.sub || "";
    if (!uid) {
      return jsonResponse(401, { ok: false, code: "invalid-token" });
    }

    const now = clock();
    const previous = lastPostByUid.get(uid) ?? 0;
    if (now - previous < cooldownMs) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((cooldownMs - (now - previous)) / 1000),
      );
      return jsonResponse(
        429,
        {
          ok: false,
          code: "rate-limited",
          retryAfterSec,
          error: `Please wait ${retryAfterSec}s before sharing another roll to Discord.`,
        },
        { "Retry-After": String(retryAfterSec) },
      );
    }

    let rawBody;
    try {
      rawBody = await readBoundedText(request);
    } catch {
      return jsonResponse(400, { ok: false, code: "invalid-request" });
    }
    if (rawBody === null) {
      return jsonResponse(413, { ok: false, code: "request-too-large" });
    }

    let input;
    try {
      input = JSON.parse(rawBody);
    } catch {
      return jsonResponse(400, { ok: false, code: "invalid-request" });
    }

    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      !Number.isInteger(input.number) ||
      input.number < 0 ||
      input.number > 1_000_000 ||
      typeof input.tier !== "string" ||
      !Object.hasOwn(TIER_META, input.tier) ||
      !Number.isSafeInteger(input.totalEP) ||
      input.totalEP < 0
    ) {
      return jsonResponse(400, { ok: false, code: "invalid-roll-payload" });
    }

    const badgeCount =
      Number.isInteger(input.badgeCount) &&
      input.badgeCount >= 0 &&
      input.badgeCount <= 500
        ? input.badgeCount
        : 0;
    const rolledAt =
      Number.isSafeInteger(input.rolledAt) &&
      input.rolledAt > 1_500_000_000_000 &&
      input.rolledAt < 8_640_000_000_000_000
        ? input.rolledAt
        : now;

    const payload = buildDiscordEmbedPayload({
      username: input.username,
      discordHandle: input.discordHandle,
      number: input.number,
      tier: input.tier,
      totalEP: input.totalEP,
      badgeCount,
      rolledAt,
      note: input.note,
    });

    let upstream;
    try {
      upstream = await fetcher(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      return jsonResponse(502, {
        ok: false,
        code: "discord-unreachable",
        error: "Could not reach Discord right now.",
      });
    }

    if (!upstream || !upstream.ok) {
      return jsonResponse(502, {
        ok: false,
        code: "discord-rejected",
        error: "Discord could not accept the share right now.",
      });
    }

    lastPostByUid.set(uid, now);
    if (lastPostByUid.size > 500) {
      for (const [key, seenAt] of lastPostByUid) {
        if (now - seenAt >= cooldownMs) lastPostByUid.delete(key);
      }
    }

    return jsonResponse(200, { ok: true });
  };
}
