import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import { BOOKMARK_LIMIT } from "./history-log.js";
import { TIERS } from "./history-tally.js";
import { accountStats, profileHighlights } from "./profile-stats.js";
import { pathForProfile } from "./router.js";
import { AVATAR_LIMIT, validAvatar } from "./progress.js";
import {
  normalizeEventBadgeIds,
  sanitizeDiscordHandle,
  verifiedEventBadgeIds,
} from "./event-badges.js";

const CARD_VERSION = 4;
const PROFILE_DESCRIPTION_LIMIT = 200;
const MAX_CARD_OUTPUT_BYTES = AVATAR_LIMIT + 16_384;
const MAX_CARD_TOKEN_CHARS = 400_000;
const KNOWN_VERSIONS = new Set([1, 2, 3, CARD_VERSION]);

const profileDescription = (value) =>
  typeof value === "string"
    ? Array.from(value).slice(0, PROFILE_DESCRIPTION_LIMIT).join("")
    : "";

const TOKEN_TAG = "z1";
const NAME_MAX = 20;
const NUMBER = /^\d{1,7}$/;

export function shareCardData(progress = {}, now = new Date()) {
  const stats = accountStats(progress);
  const highlights = profileHighlights(progress);
  const best = highlights.bestRoll;
  const events = verifiedEventBadgeIds(progress);
  const verifiedSet = new Set(events);
  const eventBadges = normalizeEventBadgeIds(
    progress.profile?.eventBadges,
  ).filter((id) => verifiedSet.has(id));
  const discordHandle = progress.profile?.showDiscordBadge
    ? sanitizeDiscordHandle(progress.profile?.discordHandle)
    : "";
  const discordVerified = Boolean(
    discordHandle && progress.profile?.discordVerified,
  );
  return {
    v: CARD_VERSION,
    name: progress.profile?.username ?? "Guest",
    description: profileDescription(progress.profile?.description),
    ...(events.length > 0 ? { events } : {}),
    ...(eventBadges.length > 0 ? { eventBadges } : {}),
    ...(discordHandle ? { discordHandle } : {}),
    ...(discordVerified ? { discordVerified: true } : {}),
    at: now.toISOString(),
    since: progress.profile?.createdAt ?? null,
    best: best
      ? { number: best.number, ep: best.ep, tier: best.tier, at: best.at }
      : null,
    rolls: stats.rolls,
    earned: stats.totalEarned,
    badges: stats.uniqueBadges,
    badgesTotal: stats.badgesTotal,
    rebirths: stats.rebirths,
    prestiges: stats.ultraRebirths,
    pins: highlights.pinned.slice(0, BOOKMARK_LIMIT).map((roll) => ({
      ...(roll.dejaVu ? { dejaVu: true } : {}),
      number: roll.number,
      ep: roll.ep,
      tier: roll.tier,
    })),
    favoriteTier: stats.favoriteTier,
    aura: highlights.aura?.name ?? null,
    companion: highlights.companion?.name ?? null,

    avatar: validAvatar(progress.profile?.avatar)
      ? progress.profile.avatar
      : null,
  };
}

const FIELD = "|";
const ITEM = ",";
const PART = ":";
const b36 = (value) => (count(value) ? count(value).toString(36) : "");
const fromB36 = (text) => (/^[0-9a-z]+$/.test(text) ? parseInt(text, 36) : 0);
const seconds = (value) => {
  const iso = isoDate(value);
  return iso ? Math.floor(Date.parse(iso) / 1000).toString(36) : "";
};
const fromSeconds = (text) => (text ? fromB36(text) * 1000 : null);
const plain = (value) =>
  typeof value === "string" ? value.replace(/[|,:]/g, "").trim() : "";

const avatarText = (value) =>
  validAvatar(value) ? value.replace(/[|]/g, "") : "";
const tierIndex = (tier) => {
  const index = TIERS.indexOf(tier);
  return index < 0 ? "" : String(index);
};
const tierAt = (text) => (text === "" ? null : (TIERS[Number(text)] ?? null));
const packRoll = (roll, withDate) =>
  roll && typeof roll === "object"
    ? [
        plain(String(roll.number ?? "")),
        b36(roll.ep),
        tierIndex(roll.tier),
        ...(withDate ? [seconds(roll.at)] : []),
        ...(roll.dejaVu ? ["dv"] : []),
      ].join(PART)
    : "";
const unpackRoll = (text, withDate) => {
  if (!text) return null;
  const [number, ep, tier, ...rest] = text.split(PART);
  const at = withDate ? rest[0] : null;
  return {
    ...(rest.includes("dv") ? { dejaVu: true } : {}),
    number,
    ep: fromB36(ep ?? ""),
    tier: tierAt(tier ?? ""),
    ...(withDate ? { at: fromSeconds(at ?? "") } : {}),
  };
};

export function encodeShareCard(card) {
  const version = Number(card?.v ?? CARD_VERSION);
  const line = [
    String(version),
    plain(card?.name),
    seconds(card?.at),
    seconds(card?.since),
    packRoll(card?.best, true),
    b36(card?.rolls),
    b36(card?.earned),
    b36(card?.badges),
    b36(card?.badgesTotal),
    b36(card?.rebirths),
    b36(card?.prestiges),
    (Array.isArray(card?.pins) ? card.pins : [])
      .map((pin) => packRoll(pin, false))
      .join(ITEM),
    tierIndex(card?.favoriteTier),
    plain(card?.aura),
    plain(card?.companion),
    avatarText(card?.avatar),
    ...(version >= 4
      ? [
          toBase64Url(strToU8(profileDescription(card?.description))),
          ...(normalizeEventBadgeIds(card?.events).length > 0 ||
          normalizeEventBadgeIds(card?.eventBadges).length > 0 ||
          sanitizeDiscordHandle(card?.discordHandle)
            ? [
                normalizeEventBadgeIds(card?.events).join(ITEM),
                normalizeEventBadgeIds(card?.eventBadges).join(ITEM),
                sanitizeDiscordHandle(card?.discordHandle),
                ...(card?.discordVerified &&
                sanitizeDiscordHandle(card?.discordHandle)
                  ? ["1"]
                  : []),
              ]
            : []),
        ]
      : []),
  ].join(FIELD);

  return TOKEN_TAG + toBase64Url(deflateSync(strToU8(line), { level: 9 }));
}

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(token) {
  if (!/^[A-Za-z0-9_-]*$/.test(token)) throw new Error("Invalid token.");
  const padded = token.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeProfileDescription(value) {
  if (!value) return "";
  try {
    return profileDescription(new TextDecoder().decode(fromBase64Url(value)));
  } catch {
    return "";
  }
}

function inflateCard(bytes) {
  const output = inflateSync(bytes, {
    out: new Uint8Array(MAX_CARD_OUTPUT_BYTES + 1),
  });
  return output.length <= MAX_CARD_OUTPUT_BYTES ? output : null;
}

export function decodeShareCard(token) {
  if (
    typeof token !== "string" ||
    !token ||
    token.length > MAX_CARD_TOKEN_CHARS
  )
    return null;
  let text;
  try {
    if (token.startsWith(TOKEN_TAG)) {
      const bytes = inflateCard(fromBase64Url(token.slice(TOKEN_TAG.length)));
      if (!bytes) return null;
      text = strFromU8(bytes);
    } else {
      const bytes = fromBase64Url(token);
      if (bytes.length > MAX_CARD_OUTPUT_BYTES) return null;
      text = new TextDecoder().decode(bytes);
    }
  } catch {
    return null;
  }
  let raw;
  if (text.startsWith("{")) {
    try {
      raw = JSON.parse(text);
    } catch {
      return null;
    }
  } else {
    const f = text.split(FIELD);

    if (
      f.length !== 15 &&
      f.length !== 16 &&
      f.length !== 17 &&
      f.length !== 20 &&
      f.length !== 21
    )
      return null;
    raw = {
      v: Number(f[0]),
      name: f[1],
      at: fromSeconds(f[2]),
      since: fromSeconds(f[3]),
      best: unpackRoll(f[4], true),
      rolls: fromB36(f[5]),
      earned: fromB36(f[6]),
      badges: fromB36(f[7]),
      badgesTotal: fromB36(f[8]),
      rebirths: fromB36(f[9]),
      prestiges: fromB36(f[10]),
      pins: f[11] ? f[11].split(ITEM).map((pin) => unpackRoll(pin, false)) : [],
      favoriteTier: tierAt(f[12]),
      aura: f[13],
      companion: f[14],
      avatar: f[15] ?? "",
      description: decodeProfileDescription(f[16] ?? ""),
      ...(f.length === 20 || f.length === 21
        ? {
            events: f[17] ? f[17].split(ITEM) : [],
            eventBadges: f[18] ? f[18].split(ITEM) : [],
            discordHandle: f[19] ?? "",
            ...(f.length === 21 && f[20] === "1"
              ? { discordVerified: true }
              : {}),
          }
        : {}),
    };
  }
  return sanitizeShareCard(raw);
}

export function sanitizeShareCard(raw) {
  if (!raw || typeof raw !== "object" || !KNOWN_VERSIONS.has(raw.v))
    return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name || name.length > NAME_MAX) return null;
  const at = isoDate(raw.at);
  if (!at) return null;
  const roll = (value, withDate) => {
    if (!value || typeof value !== "object") return null;
    const number = String(value.number ?? "");
    if (
      !NUMBER.test(number) ||
      !Number.isSafeInteger(Number(number)) ||
      Number(number) > 1_000_000
    )
      return null;
    if (!TIERS.includes(value.tier)) return null;
    const entry = {
      ...(value.dejaVu === true ? { dejaVu: true } : {}),
      number,
      ep: count(value.ep),
      tier: value.tier,
    };
    if (withDate) entry.at = isoDate(value.at);
    return entry;
  };
  const best = roll(raw.best, true);
  if (best && !best.at) best.at = null;
  const events = normalizeEventBadgeIds(raw.events);
  const verifiedSet = new Set(events);
  const eventBadges = normalizeEventBadgeIds(raw.eventBadges).filter((id) =>
    verifiedSet.has(id),
  );
  const discordHandle = sanitizeDiscordHandle(raw.discordHandle);
  const discordVerified = Boolean(
    discordHandle && raw.discordVerified === true,
  );
  return {
    v: CARD_VERSION,
    name,
    description: profileDescription(raw.description),
    ...(events.length > 0 ? { events } : {}),
    ...(eventBadges.length > 0 ? { eventBadges } : {}),
    ...(discordHandle ? { discordHandle } : {}),
    ...(discordVerified ? { discordVerified: true } : {}),
    at,
    since: isoDate(raw.since),
    best: best?.at ? best : null,
    rolls: count(raw.rolls),
    earned: count(raw.earned),
    badges: count(raw.badges),
    badgesTotal: count(raw.badgesTotal),
    rebirths: count(raw.rebirths),
    prestiges: count(raw.prestiges),
    pins: (Array.isArray(raw.pins) ? raw.pins : [])
      .slice(0, BOOKMARK_LIMIT)
      .map((pin) => roll(pin, false))
      .filter(Boolean),
    favoriteTier: TIERS.includes(raw.favoriteTier) ? raw.favoriteTier : null,
    aura: text(raw.aura),
    companion: text(raw.companion),
    avatar: validAvatar(raw.avatar) ? raw.avatar : null,
  };
}

function count(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
}

function text(value) {
  return typeof value === "string" && value.trim()
    ? value.trim().slice(0, 40)
    : null;
}

function isoDate(value) {
  const time =
    typeof value === "number" ? value : Date.parse(String(value ?? ""));
  return Number.isFinite(time) && time > 0
    ? new Date(time).toISOString()
    : null;
}

export function shareCardUrl(progress, origin, base) {
  const card = shareCardData(progress);
  const url = new URL(pathForProfile(card.name, base), origin);
  url.searchParams.set("card", encodeShareCard(card));
  return url.toString();
}

export function shareCardFromLocation(location) {
  const token = new URLSearchParams(location?.search ?? "").get("card");
  return decodeShareCard(token);
}
