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
    description: "Participated in the RNGmas 2026 & Season 2 winter event.",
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
  Object.freeze({
    id: "Season1",
    key: "season1",
    label: "First Light (S1)",
    shortLabel: "Season 1",
    accent: "#10b981",
    tint: "rgba(16, 185, 129, 0.16)",
    border: "rgba(16, 185, 129, 0.48)",
    description: "Earned progress in Battle Pass Season 1.",
  }),
  Object.freeze({
    id: "Season3",
    key: "season3",
    label: "Chests, Chests, Chests!",
    shortLabel: "Season 3",
    accent: "#ff9f1c",
    tint: "rgba(255, 159, 28, 0.18)",
    border: "rgba(255, 159, 28, 0.52)",
    description: "Earned progress in Battle Pass Season 3.",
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
  season2: "rngmas2026",
  blackfriday: "blackfriday2026",
  "black-friday-2026": "blackfriday2026",
  blackfriday2026: "blackfriday2026",
  blackout2026: "blackfriday2026",
  season1: "season1",
  "season-1": "season1",
  firstlight: "season1",
  season3: "season3",
  "season-3": "season3",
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
  "rngmas-frost",
  "rngmas-ember",
  "rngmas-hollow",
  "rngmas-golem",
  "rngmas-newyear",
  "rngmas-gingerbread",
  "rngmas-star",
  "rngmas-golden-ticket",
  "pass-snowglobe",
  "pass-carillon",
  "pass-polar-crown",
]);

const SEASON_3_OWNED = new Set(["pass-zero-mark", "pass-silver-thread"]);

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
  const pass = state.battlePass ?? null;
  const out = [];

  const participatedRngween =
    hasEventActivity(events["rngween-2026"]) ||
    [...RNGWEEN_OWNED].some((id) => owned.has(id)) ||
    history.some(
      (entry) =>
        typeof entry?.type === "string" && entry.type.startsWith("rngween-"),
    );
  if (participatedRngween) out.push("RNGween2026");

  const participatedRngmas =
    hasEventActivity(events["rngmas-2026"]) ||
    [...RNGMAS_OWNED].some((id) => owned.has(id)) ||
    (pass?.seasonId === "season-2" &&
      ((pass.xp ?? 0) > 0 || (pass.claimed?.length ?? 0) > 0)) ||
    history.some(
      (entry) =>
        typeof entry?.type === "string" &&
        (entry.type.startsWith("winter-") ||
          entry.type === "advent-claim" ||
          entry.type === "golem-smash" ||
          entry.type === "golem-reward" ||
          entry.seasonId === "season-2"),
    );
  if (participatedRngmas) out.push("RNGmas2026");

  const participatedBlackFriday =
    owned.has("blackout-2026") ||
    hasEventActivity(events["black-friday-2026"]) ||
    history.some(
      (entry) =>
        entry?.type === "sale-reward" || entry?.productId === "blackout-2026",
    );
  if (participatedBlackFriday) out.push("BlackFriday2026");

  const participatedSeason1 =
    owned.has("pass-firstlight") ||
    (pass?.seasonId === "season-1" &&
      ((pass.xp ?? 0) > 0 || (pass.claimed?.length ?? 0) > 0)) ||
    history.some((entry) => entry?.seasonId === "season-1");
  if (participatedSeason1) out.push("Season1");

  const participatedSeason3 =
    [...SEASON_3_OWNED].some((id) => owned.has(id)) ||
    (pass?.seasonId === "season-3" &&
      ((pass.xp ?? 0) > 0 ||
        (pass.claimed?.length ?? 0) > 0 ||
        pass.premium)) ||
    history.some((entry) => entry?.seasonId === "season-3");
  if (participatedSeason3) out.push("Season3");

  return out;
}

export function visibleNameEventBadges(selectedIds, verifiedIds) {
  const verified = new Set(normalizeEventBadgeIds(verifiedIds));
  return normalizeEventBadgeIds(selectedIds)
    .filter((id) => verified.has(id))
    .map((id) => resolveEventBadge(id))
    .filter(Boolean);
}

const BIO_TAG_RE = /@event:\[([^\]]{1,160})\]/gi;

export function parseDescriptionSegments(text, verifiedIds = []) {
  const source = typeof text === "string" ? text : "";
  if (!source) return [];
  const verified = new Set(normalizeEventBadgeIds(verifiedIds));
  const segments = [];
  let cursor = 0;
  BIO_TAG_RE.lastIndex = 0;
  let match;
  while ((match = BIO_TAG_RE.exec(source)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: "text", value: source.slice(cursor, match.index) });
    }
    const rawTokens = match[1]
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const badges = [];
    const unverified = [];
    const seen = new Set();
    for (const token of rawTokens) {
      const badge = resolveEventBadge(token);
      if (badge && verified.has(badge.id)) {
        if (!seen.has(badge.id)) {
          seen.add(badge.id);
          badges.push(badge);
        }
      } else {
        unverified.push(token);
      }
    }
    if (badges.length > 0) {
      segments.push({ type: "badges", badges });
    }
    if (unverified.length > 0 && badges.length === 0) {
      segments.push({ type: "unverified", tokens: unverified });
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < source.length) {
    segments.push({ type: "text", value: source.slice(cursor) });
  }
  return segments;
}

export function insertEventTagInDescription(description, badgeId, limit = 200) {
  const badge = resolveEventBadge(badgeId);
  if (!badge) return typeof description === "string" ? description : "";
  const source = typeof description === "string" ? description : "";
  BIO_TAG_RE.lastIndex = 0;
  const first = BIO_TAG_RE.exec(source);
  if (first) {
    const existing = first[1]
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const hasAlready = existing.some(
      (item) => resolveEventBadge(item)?.id === badge.id,
    );
    const nextList = hasAlready
      ? existing.filter((item) => resolveEventBadge(item)?.id !== badge.id)
      : [...existing, badge.id];
    const replacement =
      nextList.length > 0 ? `@event:[${nextList.join(",")}]` : "";
    const updated = (
      source.slice(0, first.index) +
      replacement +
      source.slice(first.index + first[0].length)
    )
      .replace(/ {2,}/g, " ")
      .trim();
    return Array.from(updated).slice(0, limit).join("");
  }
  const tag = `@event:[${badge.id}]`;
  const joined = source.trim() ? `${source.trim()} ${tag}` : tag;
  return Array.from(joined).length <= limit ? joined : source;
}

export const DISCORD_HANDLE_RE = /^[a-z0-9._]{2,32}$/i;

export function sanitizeDiscordHandle(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/^@+/, "").toLowerCase();
  if (!cleaned) return "";
  return DISCORD_HANDLE_RE.test(cleaned) ? cleaned : "";
}
