import { formatEP } from "./roll-data.js";
import { sanitizeDiscordHandle } from "./event-badges.js";

const TIER_LABELS = {
  trash: "Trash",
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  anomaly: "Anomaly",
  mythic: "Mythic",
  godly: "Godly",
};

const STATUS_TTL_MS = 5 * 60 * 1000;
let cachedStatus = null;
let cachedStatusAt = 0;

export function resetDiscordWebhookStatusCache() {
  cachedStatus = null;
  cachedStatusAt = 0;
  cachedLinkStatus = null;
  cachedLinkStatusAt = 0;
}

let cachedLinkStatus = null;
let cachedLinkStatusAt = 0;

export async function fetchDiscordLinkStatus(signal, { force = false } = {}) {
  const now = Date.now();
  if (!force && cachedLinkStatus && now - cachedLinkStatusAt < STATUS_TTL_MS) {
    return cachedLinkStatus;
  }
  try {
    const response = await fetch("/api/discord/oauth/status", {
      method: "GET",
      credentials: "same-origin",
      signal,
    });
    const contentType = response.headers?.get?.("content-type") ?? "";
    if (!response.ok || !contentType.includes("application/json")) {
      const result = { configured: false, oauthConfigured: false };
      cachedLinkStatus = result;
      cachedLinkStatusAt = now;
      return result;
    }
    const data = await response.json();
    const result = {
      configured: Boolean(data?.configured),
      oauthConfigured: Boolean(data?.oauthConfigured),
    };
    cachedLinkStatus = result;
    cachedLinkStatusAt = now;
    return result;
  } catch {
    if (signal?.aborted) return { configured: false, oauthConfigured: false };
    const result = { configured: false, oauthConfigured: false };
    cachedLinkStatus = result;
    cachedLinkStatusAt = now;
    return result;
  }
}

export async function startDiscordOAuthPopup({ idToken }) {
  if (!idToken) {
    return {
      ok: false,
      code: "sign-in-required",
      error: "Sign in to link your Discord account.",
    };
  }
  let response;
  try {
    response = await fetch("/api/discord/oauth/start", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: "{}",
    });
  } catch {
    return {
      ok: false,
      code: "network-error",
      error: "Could not reach the Discord link service.",
    };
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok || typeof body?.authorizeUrl !== "string") {
    return {
      ok: false,
      code: body?.code || "oauth-unavailable",
      error:
        body?.error || "Verified Discord linking is not configured right now.",
    };
  }
  if (typeof window === "undefined" || typeof window.open !== "function") {
    return {
      ok: false,
      code: "popup-blocked",
      error: "Popups are unavailable in this browser.",
    };
  }
  const popup = window.open(
    body.authorizeUrl,
    "rngdle-discord-oauth",
    "popup=yes,width=520,height=680",
  );
  if (!popup) {
    return {
      ok: false,
      code: "popup-blocked",
      error: "Allow popups for this site to verify with Discord.",
    };
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (outcome) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      clearInterval(poll);
      resolve(outcome);
    };
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || data.type !== "rngdle-discord-oauth") return;
      if (data.ok && data.handle) {
        finish({
          ok: true,
          handle: sanitizeDiscordHandle(data.handle),
          uid: typeof data.uid === "string" ? data.uid : "",
          verified: true,
        });
      } else {
        finish({
          ok: false,
          code: "oauth-failed",
          error: data.error || "Discord authorization was cancelled.",
        });
      }
    };
    window.addEventListener("message", onMessage);
    const poll = setInterval(() => {
      if (popup.closed) {
        finish({
          ok: false,
          code: "popup-closed",
          error: "Discord authorization window was closed before finishing.",
        });
      }
    }, 450);
  });
}

export function formatDiscordRollText({
  username = "Player",
  discordHandle = "",
  number,
  tier = "common",
  totalEP = 0,
  badges = [],
  note = "",
}) {
  const safeName =
    String(username || "Player")
      .trim()
      .slice(0, 24) || "Player";
  const handle = sanitizeDiscordHandle(discordHandle);
  const label = TIER_LABELS[tier] ?? "Common";
  const numText = Number.isInteger(number)
    ? number.toLocaleString("en-US")
    : String(number ?? 0);
  const epText = formatEP(Math.max(0, Math.round(Number(totalEP) || 0)));
  const badgeCount = Array.isArray(badges) ? badges.length : 0;
  const parts = [
    `**${safeName}**${handle ? ` (@${handle})` : ""} rolled **${numText}** (${label}) for **+${epText} EP** in RNGdle Infinite`,
  ];
  if (badgeCount > 0) {
    parts.push(`${badgeCount} ${badgeCount === 1 ? "badge" : "badges"}`);
  }
  const cleanNote = typeof note === "string" ? note.trim().slice(0, 120) : "";
  if (cleanNote) parts.push(`"${cleanNote}"`);
  return parts.join(" · ");
}

export async function fetchDiscordWebhookStatus(
  signal,
  { force = false } = {},
) {
  const now = Date.now();
  if (!force && cachedStatus && now - cachedStatusAt < STATUS_TTL_MS) {
    return cachedStatus;
  }
  try {
    const response = await fetch("/api/discord/status", {
      method: "GET",
      credentials: "same-origin",
      signal,
    });
    const contentType = response.headers?.get?.("content-type") ?? "";
    if (!response.ok || !contentType.includes("application/json")) {
      const result = { configured: false };
      cachedStatus = result;
      cachedStatusAt = now;
      return result;
    }
    const data = await response.json();
    const result = { configured: Boolean(data?.configured) };
    cachedStatus = result;
    cachedStatusAt = now;
    return result;
  } catch {
    if (signal?.aborted) return { configured: false };
    const result = { configured: false };
    cachedStatus = result;
    cachedStatusAt = now;
    return result;
  }
}

export async function copyDiscordText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  return false;
}

export async function shareRollToDiscord({
  idToken = null,
  username = "Player",
  discordHandle = "",
  showDiscordBadge = false,
  number,
  tier = "common",
  totalEP = 0,
  badges = [],
  rolledAt = Date.now(),
  note = "",
  allowClipboardFallback = true,
}) {
  const text = formatDiscordRollText({
    username,
    discordHandle: showDiscordBadge ? discordHandle : "",
    number,
    tier,
    totalEP,
    badges,
    note,
  });

  if (idToken) {
    const status = await fetchDiscordWebhookStatus();
    if (!status.configured) {
      if (!allowClipboardFallback) {
        return { ok: false, mode: "skipped", reason: "unconfigured", text };
      }
      const copied = await copyDiscordText(text);
      return { ok: copied, mode: "copied", reason: "unconfigured", text };
    }
    try {
      const response = await fetch("/api/discord/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          username: String(username || "Player")
            .trim()
            .slice(0, 24),
          discordHandle: showDiscordBadge
            ? sanitizeDiscordHandle(discordHandle)
            : "",
          number,
          tier,
          totalEP: Math.max(0, Math.round(Number(totalEP) || 0)),
          badgeCount: Array.isArray(badges) ? badges.length : 0,
          rolledAt: Number.isFinite(rolledAt)
            ? Math.floor(rolledAt)
            : Date.now(),
          note: typeof note === "string" ? note.trim().slice(0, 120) : "",
        }),
      });
      if (response.ok) {
        return { ok: true, mode: "webhook", text };
      }
      if (response.status === 429) {
        const body = await response.json().catch(() => ({}));
        return {
          ok: false,
          mode: "rate-limited",
          error: body?.error || "Wait a moment before posting again.",
          text,
        };
      }
      if (response.status === 503 || response.status === 404) {
        cachedStatus = { configured: false };
        cachedStatusAt = Date.now();
        if (!allowClipboardFallback) {
          return { ok: false, mode: "skipped", reason: "unconfigured", text };
        }
        const copied = await copyDiscordText(text);
        return { ok: copied, mode: "copied", reason: "unconfigured", text };
      }
    } catch {}
  }

  if (!allowClipboardFallback) {
    return {
      ok: false,
      mode: "skipped",
      reason: idToken ? "offline" : "guest",
      text,
    };
  }
  const copied = await copyDiscordText(text);
  return {
    ok: copied,
    mode: "copied",
    reason: idToken ? "offline" : "guest",
    text,
  };
}
