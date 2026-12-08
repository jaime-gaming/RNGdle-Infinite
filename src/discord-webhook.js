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
