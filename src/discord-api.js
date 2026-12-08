import {
  createFirebaseTokenVerifier,
  TokenVerificationUnavailable,
} from "./worker-firebase-auth.js";

const STATUS_PATH = "/api/discord/status";
const SHARE_PATH = "/api/discord/share";
const MAX_BODY_BYTES = 1024;
const COOLDOWN_MS = 30_000;
const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d{16,22}\/[A-Za-z0-9_-]{40,120}(?:\?thread_id=\d{16,22})?$/;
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
  return pathname === STATUS_PATH || pathname === SHARE_PATH;
}

export function isValidDiscordWebhookUrl(raw) {
  return typeof raw === "string" && DISCORD_WEBHOOK_RE.test(raw.trim());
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

    if (url.pathname === STATUS_PATH) {
      if (request.method !== "GET") {
        return jsonResponse(405, { ok: false, code: "method-not-allowed" });
      }
      return jsonResponse(200, { ok: true, configured });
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
