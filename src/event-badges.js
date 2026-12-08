import { RNGMAS_COSMETICS } from "./rngmas.js";
import { WINTER_COMPANION_SKINS } from "./winter-companions.js";

export const EVENT_BADGE_CATALOG = Object.freeze([
  Object.freeze({
    id: "RNGween2026",
    key: "rngween2026",
    label: "RNGween 2026",
    shortLabel: "RNGween '26",
    accent: "#f97316",
    tint: "rgba(249, 115, 22, 0.16)",
    border: "rgba(249, 115, 22, 0.48)",
    description: "Participated in the RNGween 2026 event.",
  }),
  Object.freeze({
    id: "RNGmas2026",
    key: "rngmas2026",
    label: "RNGmas 2026",
    shortLabel: "RNGmas '26",
    accent: "#38bdf8",
    tint: "rgba(56, 189, 248, 0.16)",
    border: "rgba(56, 189, 248, 0.48)",
    description: "Participated in the RNGmas 2026 winter event.",
  }),
  Object.freeze({
    id: "BlackFriday2026",
    key: "blackfriday2026",
    label: "Black Friday 2026",
    shortLabel: "Blackout '26",
    accent: "#a78bfa",
    tint: "rgba(167, 139, 250, 0.16)",
    border: "rgba(167, 139, 250, 0.48)",
    description: "Participated in the Black Friday 2026 sale.",
  }),
]);

export const EVENT_BADGE_LIMIT = EVENT_BADGE_CATALOG.length;

const badgeByKey = new Map(
  EVENT_BADGE_CATALOG.map((badge) => [badge.key, badge]),
);

const ALIASES = Object.freeze({
  rngween: "rngween2026",
  "rngween-2026": "rngween2026",
  rngween2026: "rngween2026",
  halloween2026: "rngween2026",
  rngmas: "rngmas2026",
  "rngmas-2026": "rngmas2026",
  rngmas2026: "rngmas2026",
  blackfriday: "blackfriday2026",
  "black-friday-2026": "blackfriday2026",
  blackfriday2026: "blackfriday2026",
  blackout2026: "blackfriday2026",
});

const RNGWEEN_OWNED = new Set([
  "blood-moon",
  "hexbound",
  "hollow-lantern",
  "jack-o-glow",
  "phantom-veil",
  "witchfire",
]);

const RNGMAS_OWNED = new Set([
  ...RNGMAS_COSMETICS.map((item) => item.id),
  ...WINTER_COMPANION_SKINS.map((item) => item.id),
]);

export function resolveEventBadge(token) {
  if (typeof token !== "string") return null;
  const key = ALIASES[token.trim().toLowerCase().replace(/\s+/g, "")];
  return key ? (badgeByKey.get(key) ?? null) : null;
}

export function normalizeEventBadgeIds(raw, limit = EVENT_BADGE_LIMIT) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const badge = resolveEventBadge(item);
    if (!badge || seen.has(badge.id)) continue;
    seen.add(badge.id);
    out.push(badge.id);
    if (out.length >= limit) break;
  }
  return out;
}

function hasEventActivity(record) {
  if (!record || typeof record !== "object") return false;
  for (const value of Object.values(record)) {
    if (typeof value === "number" && value > 0) return true;
    if (typeof value === "boolean" && value) return true;
    if (Array.isArray(value) && value.length > 0) return true;
    if (value && typeof value === "object" && hasEventActivity(value)) {
      return true;
    }
  }
  return false;
}

export function verifiedEventBadgeIds(state) {
  if (!state || typeof state !== "object") return [];
  const owned = new Set(Array.isArray(state.owned) ? state.owned : []);
  const events =
    state.events && typeof state.events === "object" ? state.events : {};
  const history = Array.isArray(state.history) ? state.history : [];
  const out = [];

  const participatedRngween =
    Boolean(state.rngweenLimited?.skinEarned) ||
    Boolean(state.rngweenLimited?.finaleEarned) ||
    (Array.isArray(state.rngweenLimited?.auras) &&
      state.rngweenLimited.auras.length > 0) ||
    hasEventActivity(state.tasks?.rngween) ||
    hasEventActivity(events["rngween-2026"]) ||
    [...RNGWEEN_OWNED].some((id) => owned.has(id)) ||
    history.some(
      (entry) =>
        typeof entry?.type === "string" && entry.type.startsWith("rngween-"),
    );
  if (participatedRngween) out.push("RNGween2026");

  const participatedRngmas =
    Boolean(state.rngmas?.participant) ||
    (Array.isArray(state.rngmas?.auras) && state.rngmas.auras.length > 0) ||
    (Array.isArray(state.rngmas?.skins) && state.rngmas.skins.length > 0) ||
    hasEventActivity(events["rngmas-2026"]) ||
    [...RNGMAS_OWNED].some((id) => owned.has(id)) ||
    history.some(
      (entry) =>
        typeof entry?.type === "string" &&
        (entry.type.startsWith("winter-") ||
          entry.type === "advent-claim" ||
          entry.type === "golem-smash" ||
          entry.type === "golem-reward"),
    );
  if (participatedRngmas) out.push("RNGmas2026");

  const participatedBlackFriday =
    Boolean(state.blackFriday?.skinEarned) ||
    (typeof state.blackFriday?.stamps === "number" &&
      state.blackFriday.stamps > 0) ||
    owned.has("blackout-2026") ||
    hasEventActivity(events["black-friday-2026"]) ||
    history.some(
      (entry) =>
        entry?.type === "sale-reward" || entry?.productId === "blackout-2026",
    );
  if (participatedBlackFriday) out.push("BlackFriday2026");

  return out;
}

export function visibleNameEventBadges(selectedIds, verifiedIds) {
  const verified = new Set(normalizeEventBadgeIds(verifiedIds));
  return normalizeEventBadgeIds(selectedIds)
    .filter((id) => verified.has(id))
    .map((id) => resolveEventBadge(id))
    .filter(Boolean);
}

const BIO_TAG_RE = /@event:\[[^\]]{0,160}\]/gi;

export function stripEventBioTags(text) {
  if (typeof text !== "string" || !text) return "";
  return text
    .replace(BIO_TAG_RE, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export const DISCORD_HANDLE_RE = /^[a-z0-9._]{2,32}$/i;

export function sanitizeDiscordHandle(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/^@+/, "").toLowerCase();
  if (!cleaned) return "";
  return DISCORD_HANDLE_RE.test(cleaned) ? cleaned : "";
}
