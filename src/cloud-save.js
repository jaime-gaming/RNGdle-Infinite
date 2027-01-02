import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { firestoreDb, firebaseConfigured } from "./firebase.js";
import {
  PUBLIC_PROFILE_COLLECTION,
  publicProfileDocument,
  publicProfileId,
} from "./public-profile.js";
import { allTimeTally } from "./profile-stats.js";
import {
  parseAndRepairProgress,
  preservePermanentCosmetics,
  validAvatar,
} from "./progress.js";
import {
  isReadableSave,
  packVaultSave,
  unpackVaultSave,
  writeCloudRecovery,
} from "./save-vault.js";
import { productById } from "./shop-data.js";
import { RNGWEEN_RESALE_PRICE, isResaleCosmetic } from "./black-friday.js";
import { BATTLE_PASS_PREMIUM_PRICE, passLevelForXp } from "./battle-pass.js";
import {
  UNKNOWN_CLOUD_OWNER,
  isCloudUserDeleted,
  readCloudOwner,
  writeCloudOwner,
} from "./save-owner.js";

export { readCloudOwner, writeCloudOwner };

const CLOUD_SAVE_COLLECTION = "player_saves";
const CLOUD_PROFILE_SETTINGS_COLLECTION = "cloud_profile_settings";
const CLOUD_PROFILE_NAME_COLLECTION = "cloud_profile_names";
const CLOUD_SAVE_WRITE_LIMIT_COLLECTION = "cloud_save_write_limits";
const CLOUD_PUBLIC_PROFILE_WRITE_LIMIT_COLLECTION =
  "cloud_public_profile_write_limits";
const PUBLIC_PROFILE_OWNER_COLLECTION = "public_profile_owners";
const CLOUD_SAVE_WRITE_INTERVAL_MS = 2_000;

const CLOUD_PROFILE_RENAME_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1_000;
const CLOUD_PROFILE_AVATAR_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1_000;
const CLOUD_DIRTY_KEY = "rng-infinite-cloud-dirty-v1";
const CLOUD_DIRTY_USER_PREFIX = `${CLOUD_DIRTY_KEY}:`;
const CLOUD_CACHE_PREFIX = "rng-infinite-cloud-cache-v1:";
const UNKNOWN_CLOUD_CACHE_KEY = `${CLOUD_CACHE_PREFIX}unknown-owner`;

const FIRESTORE_SAVE_LIMIT_BYTES = 900_000;

function storageRef(storage) {
  try {
    return storage ?? globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function cloudAccountOwnsLocalSave(userId, localOwner) {
  return (
    typeof userId === "string" &&
    userId.length > 0 &&
    typeof localOwner === "string" &&
    localOwner === userId
  );
}

export function readCloudDirtyOwner(storage) {
  try {
    return storageRef(storage)?.getItem(CLOUD_DIRTY_KEY) ?? "";
  } catch {
    return "";
  }
}

function cloudDirtyKey(userId) {
  return `${CLOUD_DIRTY_USER_PREFIX}${encodeURIComponent(userId)}`;
}

export function isCloudDirty(userId, storage) {
  if (!userId) return false;
  try {
    const target = storageRef(storage);
    return Boolean(
      target &&
      (target.getItem(cloudDirtyKey(userId)) === "1" ||
        target.getItem(CLOUD_DIRTY_KEY) === userId),
    );
  } catch {
    return false;
  }
}

export function markCloudDirty(userId, storage) {
  if (!userId) return false;
  try {
    const target = storageRef(storage);
    if (!target) return false;

    const previousOwner = target.getItem(CLOUD_DIRTY_KEY);
    if (previousOwner && previousOwner !== userId)
      target.setItem(cloudDirtyKey(previousOwner), "1");
    target.setItem(cloudDirtyKey(userId), "1");
    target.setItem(CLOUD_DIRTY_KEY, userId);
    return true;
  } catch {
    return false;
  }
}

export function clearCloudDirty(userId, storage) {
  try {
    const target = storageRef(storage);
    if (!target) return false;
    if (userId) {
      target.removeItem(cloudDirtyKey(userId));
      if (target.getItem(CLOUD_DIRTY_KEY) === userId)
        target.removeItem(CLOUD_DIRTY_KEY);
    } else {
      target.removeItem(CLOUD_DIRTY_KEY);
      for (let index = target.length - 1; index >= 0; index--) {
        const key = target.key(index);
        if (key?.startsWith(CLOUD_DIRTY_USER_PREFIX)) target.removeItem(key);
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function selectLocalSaveForCloudUser({
  userId,
  localOwner,
  localProgress,
  cachedProgress,
  emptyProgress,
}) {
  if (localOwner && localOwner !== userId)
    return {
      progress: cachedProgress ?? emptyProgress,
      owner: cachedProgress ? userId : null,
    };
  return { progress: localProgress, owner: localOwner || null };
}

export function accountSwitchSnapshot({
  localRaw,
  progress,
  localSaveHealthy = true,
}) {
  if (localSaveHealthy && typeof localRaw === "string" && localRaw)
    return localRaw;
  return JSON.stringify(progress);
}

function cloudCacheKey(userId) {
  return userId === UNKNOWN_CLOUD_OWNER
    ? UNKNOWN_CLOUD_CACHE_KEY
    : `${CLOUD_CACHE_PREFIX}uid:${encodeURIComponent(userId)}`;
}

function legacyCloudCacheKey(userId) {
  return `${CLOUD_CACHE_PREFIX}${encodeURIComponent(userId)}`;
}

export function cacheLocalSaveForUser(userId, raw, storage) {
  if (typeof userId === "string" && isCloudUserDeleted(userId, storage))
    return false;
  if (
    (typeof userId !== "string" && userId !== UNKNOWN_CLOUD_OWNER) ||
    (typeof userId === "string" && !userId) ||
    typeof raw !== "string" ||
    !raw
  )
    return false;
  try {
    const target = storageRef(storage);
    if (!target || !isReadableSave(raw)) return false;
    target.setItem(cloudCacheKey(userId), packVaultSave(unpackVaultSave(raw)));
    return true;
  } catch {
    return false;
  }
}

export function readCachedSaveForUser(userId, storage) {
  if (
    !userId ||
    userId === UNKNOWN_CLOUD_OWNER ||
    isCloudUserDeleted(userId, storage)
  )
    return null;
  try {
    const target = storageRef(storage);
    const cached =
      target?.getItem(cloudCacheKey(userId)) ??
      target?.getItem(legacyCloudCacheKey(userId)) ??
      null;
    return cached ? unpackVaultSave(cached) : null;
  } catch {
    return null;
  }
}

export function removeCachedSaveForUser(userId, storage) {
  if (typeof userId !== "string" || !userId) return false;
  try {
    const target = storageRef(storage);
    if (!target) return false;
    target.removeItem(cloudCacheKey(userId));
    target.removeItem(legacyCloudCacheKey(userId));
    return true;
  } catch {
    return false;
  }
}

const CLOUD_MARK_PREFIX = "rng-infinite-cloud-mark-v1:";

function cloudMarkKey(userId) {
  return `${CLOUD_MARK_PREFIX}${encodeURIComponent(userId)}`;
}

export function cloudSaveFingerprint(raw) {
  const text =
    typeof raw === "string" ? raw : raw == null ? "" : JSON.stringify(raw);
  if (!text) return "";
  let high = 0x811c9dc5;
  let low = 0xc2b2ae35;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    high = Math.imul(high ^ code, 0x01000193) >>> 0;
    low = Math.imul(low ^ code, 0x85ebca6b) >>> 0;
  }
  return `${text.length.toString(36)}:${high.toString(36)}${low.toString(36)}`;
}

export function readCloudSyncMark(userId, storage) {
  if (typeof userId !== "string" || !userId) return null;
  try {
    const raw = storageRef(storage)?.getItem(cloudMarkKey(userId));
    if (typeof raw !== "string" || !raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return null;
    return {
      saveHash: typeof parsed.saveHash === "string" ? parsed.saveHash : "",
      profileId: typeof parsed.profileId === "string" ? parsed.profileId : null,
      usernameKey:
        typeof parsed.usernameKey === "string" ? parsed.usernameKey : null,
      authoritative: parsed.authoritative === true,
    };
  } catch {
    return null;
  }
}

export function writeCloudSyncMark(userId, mark, storage) {
  if (typeof userId !== "string" || !userId || !mark) return false;
  try {
    const target = storageRef(storage);
    if (!target) return false;
    target.setItem(
      cloudMarkKey(userId),
      JSON.stringify({
        saveHash: typeof mark.saveHash === "string" ? mark.saveHash : "",
        profileId: typeof mark.profileId === "string" ? mark.profileId : null,
        usernameKey:
          typeof mark.usernameKey === "string" ? mark.usernameKey : null,
        authoritative: mark.authoritative === true,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function cloudSyncTrust({
  mark,
  cloudExists,
  cloudSaveData,
  cloudProfileId = null,
}) {
  if (!mark || !cloudExists || !cloudProfileId)
    return { trusted: false, localAuthoritative: false };
  const sameDocument = Boolean(
    mark.saveHash && mark.saveHash === cloudSaveFingerprint(cloudSaveData),
  );
  const sameGameProfile = mark.profileId === cloudProfileId;
  return {
    trusted: sameDocument && sameGameProfile,
    localAuthoritative: Boolean(mark.authoritative && sameGameProfile),
  };
}

export function clearCloudSyncMark(userId, storage) {
  if (typeof userId !== "string" || !userId) return false;
  try {
    storageRef(storage)?.removeItem(cloudMarkKey(userId));
    return true;
  } catch {
    return false;
  }
}

function safeAmount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function uniqueIds(value) {
  return new Set(
    Array.isArray(value)
      ? value.filter((id) => typeof id === "string" && id.length > 0)
      : [],
  );
}

function investedWealth(progress) {
  let wealth = safeAmount(progress.balance);
  for (const id of uniqueIds(progress.owned)) {
    const item = productById.get(id);

    const price =
      safeAmount(item?.price) ||
      (isResaleCosmetic(item) ? RNGWEEN_RESALE_PRICE : 0);
    wealth = Math.min(Number.MAX_SAFE_INTEGER, wealth + price);
  }
  wealth = Math.min(
    Number.MAX_SAFE_INTEGER,
    wealth + passLifetimePremium(progress) * BATTLE_PASS_PREMIUM_PRICE,
  );
  return wealth;
}

export function compareSaveEpoch(local, cloud) {
  if (!local?.profile || !cloud?.profile) return "incomparable";
  if (local.profile.id !== cloud.profile.id) return "incomparable";
  for (const key of ["freshStarts", "rollbacks", "ultraRebirths", "rebirths"]) {
    const a = safeAmount(local[key]);
    const b = safeAmount(cloud[key]);
    if (a > b) return "local";
    if (a < b) return "cloud";
  }
  return "same";
}

export function saveHasProgress(progress) {
  if (!progress?.profile) return false;
  if (progress.pendingRoll) return true;
  if (safeAmount(progress.balance) > 0) return true;
  for (const key of [
    "totalEarned",
    "cycleEarnedEP",
    "rebirths",
    "ultraRebirths",
    "rollbacks",
    "freshStarts",
    "surplusBanked",
  ])
    if (safeAmount(progress[key]) > 0) return true;
  for (const key of ["owned", "discovered", "pets", "skills"])
    if (uniqueIds(progress[key]).size > 0) return true;
  if (uniqueIds(progress.rngweenLimited?.auras).size > 0) return true;
  if (progress.rngweenLimited?.skinEarned) return true;
  if (progress.rngweenLimited?.finaleEarned) return true;
  if (safeAmount(progress.blackFriday?.stamps) > 0) return true;
  if (progress.blackFriday?.skinEarned) return true;
  if (uniqueIds(progress.rngmas?.claimed).size > 0) return true;
  if (uniqueIds(progress.rngmas?.ornaments?.claimed).size > 0) return true;
  if (
    progress.rngmas?.finale ||
    progress.rngmas?.cabinGift ||
    progress.rngmas?.cabinGifts?.length
  )
    return true;
  if (
    safeAmount(progress.rngmas?.snowcoinsEarned) > 0 ||
    uniqueIds(progress.rngmas?.marketPurchases).size > 0
  )
    return true;
  if (
    safeAmount(progress.rngmas?.festival?.rolls) > 0 ||
    safeAmount(progress.rngmas?.festival?.seven) > 0 ||
    (Array.isArray(progress.rngmas?.festival?.digits) &&
      progress.rngmas.festival.digits.length > 0) ||
    uniqueIds(progress.rngmas?.festival?.claimed).size > 0
  )
    return true;
  if (
    Object.values(progress.rngmas?.festival?.live ?? {}).some(
      (entry) =>
        safeAmount(entry?.count) > 0 ||
        (Array.isArray(entry?.digits) && entry.digits.length > 0) ||
        entry?.claimed,
    )
  )
    return true;
  for (const record of Object.values(progress.rngmas?.golems ?? {}))
    if (
      record?.defeated ||
      safeAmount(record?.damage) > 0 ||
      safeAmount(record?.count) > 0 ||
      safeAmount(record?.gameRounds) > 0 ||
      safeAmount(record?.gameTurns) > 0 ||
      safeAmount(record?.rollMarks) > 0 ||
      record?.armed === true
    )
      return true;
  if (passLifetimeXp(progress) > 0) return true;
  if (passLifetimeClaims(progress) > 0) return true;
  if (passLifetimePremium(progress) > 0) return true;
  if (Array.isArray(progress.history) && progress.history.length > 0)
    return true;
  const tally = allTimeTally(progress);
  return tally.rolls > 0 || tally.spent > 0;
}

function passLifetimeXp(progress) {
  const pass = progress?.battlePass;
  return (
    safeAmount(pass?.xp) +
    (Array.isArray(pass?.archive)
      ? pass.archive.reduce((total, entry) => total + safeAmount(entry?.xp), 0)
      : 0)
  );
}

function passLifetimeClaims(progress) {
  const pass = progress?.battlePass;
  return (
    uniqueIds(pass?.claimed).size +
    (Array.isArray(pass?.archive)
      ? pass.archive.reduce(
          (total, entry) => total + safeAmount(entry?.claimed),
          0,
        )
      : 0)
  );
}

function passLifetimePremium(progress) {
  const pass = progress?.battlePass;
  return (
    (pass?.premium ? 1 : 0) +
    (Array.isArray(pass?.archive)
      ? pass.archive.filter((entry) => entry?.premium).length
      : 0)
  );
}

function resourceTotal(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
  return Object.values(value).reduce((total, amount) => {
    const next = total + safeAmount(amount);
    return Math.min(Number.MAX_SAFE_INTEGER, next);
  }, 0);
}

function offlineRollsWaiting(progress) {
  const batch = progress?.offline?.batch;
  if (!Array.isArray(batch?.numbers)) return 0;
  return Math.max(0, batch.numbers.length - safeAmount(batch.index));
}

export function saveProgressScore(progress) {
  if (!progress?.profile) return 0;
  const tally = allTimeTally(progress);
  const badges = new Set([
    ...uniqueIds(progress.discovered),
    ...uniqueIds(tally.discovered),
  ]);
  let score = 0;
  score += safeAmount(tally.rolls) * 120;
  score += badges.size * 200;
  score += uniqueIds(tally.badges).size * 20;
  score += uniqueIds(progress.owned).size * 60;
  score += uniqueIds(progress.pets).size * 300;
  score += uniqueIds(progress.skills).size * 300;
  score += safeAmount(progress.rebirths) * 1500;
  score += safeAmount(progress.ultraRebirths) * 6000;
  score += safeAmount(progress.rollbacks) * 9000;
  score += safeAmount(progress.freshStarts) * 25000;
  score += safeAmount(tally.best?.ep);
  const wealth = Math.min(
    Number.MAX_SAFE_INTEGER,
    safeAmount(progress.totalEarned) + investedWealth(progress),
  );
  score += Math.round(Math.log10(wealth + 10) * 600);
  score += Math.round(Math.log10(safeAmount(progress.cycleEarnedEP) + 1) * 200);
  score += safeAmount(progress.surplusBanked) * 40;
  score += Math.round(Math.log10(safeAmount(tally.spent) + 1) * 80);
  score += safeAmount(progress.blackFriday?.stamps) * 40;
  score += uniqueIds(progress.rngmas?.claimed).size * 25;
  score += uniqueIds(progress.rngmas?.ornaments?.claimed).size * 75;
  if (progress.rngmas?.finale) score += 100;
  score += uniqueIds(progress.rngmas?.cabinGifts).size * 35;
  if (progress.rngmas?.cabinGift) score += 100;
  score += Math.min(1000, safeAmount(progress.rngmas?.snowcoinsEarned));
  score +=
    safeAmount(progress.rngmas?.festival?.rolls) +
    safeAmount(progress.rngmas?.festival?.seven);
  score += uniqueIds(progress.rngmas?.festival?.claimed).size * 50;
  score +=
    (Array.isArray(progress.rngmas?.festival?.digits)
      ? progress.rngmas.festival.digits.length
      : 0) * 3;
  for (const entry of Object.values(progress.rngmas?.festival?.live ?? {}))
    score +=
      safeAmount(entry?.count) +
      (entry?.claimed ? 50 : 0) +
      (Array.isArray(entry?.digits) ? entry.digits.length : 0);

  score += uniqueIds(progress.rngmas?.marketPurchases).size * 25;
  for (const record of Object.values(progress.rngmas?.golems ?? {})) {
    if (record?.defeated) score += 200;
    score +=
      safeAmount(record?.count) +
      safeAmount(record?.gameRounds) +
      safeAmount(record?.rollMarks);
    score += Math.min(200, Math.round(safeAmount(record?.damage) / 10000));
  }
  score += Math.round(
    Math.log10(safeAmount(progress.blackFriday?.spent) + 1) * 60,
  );
  score += uniqueIds(progress.rngweenLimited?.auras).size * 120;
  score += passLifetimeClaims(progress) * 30;
  score += Math.round(passLifetimeXp(progress) / 10);
  score += safeAmount(progress.flywheelCharge) * 40;
  score += resourceTotal(progress.skillCharge) * 30;
  score += resourceTotal(progress.battlePass?.boosts?.charges) * 50;
  score += safeAmount(progress.tasks?.skip?.tokens) * 180;
  score += offlineRollsWaiting(progress) * 120;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.round(score));
}

export function compareSaveRichness(local, cloud) {
  if (!local?.profile && !cloud?.profile) return "equal";
  if (!local?.profile) return "cloud";
  if (!cloud?.profile) return "local";
  if (local.profile.id !== cloud.profile.id) return "incomparable";

  const localTally = allTimeTally(local);
  const cloudTally = allTimeTally(cloud);
  let localAhead = false;
  let cloudAhead = false;
  const compareNumber = (left, right) => {
    const a = safeAmount(left);
    const b = safeAmount(right);
    if (a > b) localAhead = true;
    else if (a < b) cloudAhead = true;
  };
  const compareSet = (left, right) => {
    const a = uniqueIds(left);
    const b = uniqueIds(right);
    for (const id of a) if (!b.has(id)) localAhead = true;
    for (const id of b) if (!a.has(id)) cloudAhead = true;
  };
  const compareFlag = (left, right) => {
    if (Boolean(left) && !Boolean(right)) localAhead = true;
    else if (!Boolean(left) && Boolean(right)) cloudAhead = true;
  };

  compareNumber(local.balance, cloud.balance);
  compareNumber(investedWealth(local), investedWealth(cloud));
  for (const key of [
    "totalEarned",
    "cycleEarnedEP",
    "rebirths",
    "ultraRebirths",
    "rollbacks",
    "freshStarts",
    "surplusBanked",
  ])
    compareNumber(local[key], cloud[key]);
  for (const key of ["rolls", "spent"])
    compareNumber(localTally[key], cloudTally[key]);
  compareNumber(localTally.best?.ep, cloudTally.best?.ep);
  compareNumber(local.flywheelCharge, cloud.flywheelCharge);
  compareNumber(local.tasks?.skip?.tokens, cloud.tasks?.skip?.tokens);
  compareNumber(offlineRollsWaiting(local), offlineRollsWaiting(cloud));

  for (const key of ["discovered", "owned", "pets", "skills"])
    compareSet(local[key], cloud[key]);
  compareSet(localTally.badges, cloudTally.badges);
  compareSet(localTally.discovered, cloudTally.discovered);
  compareSet(localTally.pets, cloudTally.pets);
  compareSet(local.rngweenLimited?.auras, cloud.rngweenLimited?.auras);
  compareSet(
    Object.keys(local.skillCharge ?? {}).filter(
      (id) => safeAmount(local.skillCharge?.[id]) > 0,
    ),
    Object.keys(cloud.skillCharge ?? {}).filter(
      (id) => safeAmount(cloud.skillCharge?.[id]) > 0,
    ),
  );
  compareSet(
    Object.keys(local.battlePass?.boosts?.charges ?? {}).filter(
      (id) => safeAmount(local.battlePass?.boosts?.charges?.[id]) > 0,
    ),
    Object.keys(cloud.battlePass?.boosts?.charges ?? {}).filter(
      (id) => safeAmount(cloud.battlePass?.boosts?.charges?.[id]) > 0,
    ),
  );
  compareNumber(
    resourceTotal(local.skillCharge),
    resourceTotal(cloud.skillCharge),
  );
  compareNumber(
    resourceTotal(local.battlePass?.boosts?.charges),
    resourceTotal(cloud.battlePass?.boosts?.charges),
  );
  compareFlag(
    local.rngweenLimited?.skinEarned,
    cloud.rngweenLimited?.skinEarned,
  );
  compareFlag(
    local.rngweenLimited?.finaleEarned,
    cloud.rngweenLimited?.finaleEarned,
  );

  compareNumber(local.blackFriday?.stamps, cloud.blackFriday?.stamps);
  compareNumber(local.blackFriday?.spent, cloud.blackFriday?.spent);
  compareFlag(local.blackFriday?.skinEarned, cloud.blackFriday?.skinEarned);
  compareNumber(
    uniqueIds(local.rngmas?.claimed).size,
    uniqueIds(cloud.rngmas?.claimed).size,
  );
  compareSet(
    local.rngmas?.ornaments?.claimed,
    cloud.rngmas?.ornaments?.claimed,
  );
  compareFlag(local.rngmas?.finale, cloud.rngmas?.finale);
  compareFlag(local.rngmas?.cabinGift, cloud.rngmas?.cabinGift);
  compareSet(local.rngmas?.cabinGifts, cloud.rngmas?.cabinGifts);
  compareNumber(local.rngmas?.snowcoinsEarned, cloud.rngmas?.snowcoinsEarned);
  compareNumber(
    local.rngmas?.snowcoinsExchanged,
    cloud.rngmas?.snowcoinsExchanged,
  );
  compareSet(local.rngmas?.marketPurchases, cloud.rngmas?.marketPurchases);
  const lf = local.rngmas?.festival,
    cf = cloud.rngmas?.festival;
  compareNumber(lf?.rolls, cf?.rolls);
  compareNumber(lf?.seven, cf?.seven);
  compareSet(
    Array.isArray(lf?.digits) ? lf.digits.map(String) : [],
    Array.isArray(cf?.digits) ? cf.digits.map(String) : [],
  );
  compareSet(lf?.claimed, cf?.claimed);
  compareSet(lf?.rewardClaims, cf?.rewardClaims);
  for (const id of new Set([
    ...Object.keys(lf?.live ?? {}),
    ...Object.keys(cf?.live ?? {}),
  ])) {
    compareNumber(lf?.live?.[id]?.count, cf?.live?.[id]?.count);
    compareFlag(lf?.live?.[id]?.claimed, cf?.live?.[id]?.claimed);
    compareSet(
      Array.isArray(lf?.live?.[id]?.digits)
        ? lf.live[id].digits.map(String)
        : [],
      Array.isArray(cf?.live?.[id]?.digits)
        ? cf.live[id].digits.map(String)
        : [],
    );
  }
  const localGolems = local.rngmas?.golems ?? {};
  const cloudGolems = cloud.rngmas?.golems ?? {};
  for (const id of new Set([
    ...Object.keys(localGolems),
    ...Object.keys(cloudGolems),
  ])) {
    compareNumber(localGolems[id]?.damage, cloudGolems[id]?.damage);
    compareNumber(localGolems[id]?.count, cloudGolems[id]?.count);
    compareNumber(localGolems[id]?.gameRounds, cloudGolems[id]?.gameRounds);
    compareNumber(localGolems[id]?.gameTurns, cloudGolems[id]?.gameTurns);
    compareNumber(localGolems[id]?.rollMarks, cloudGolems[id]?.rollMarks);
    if (
      !localGolems[id]?.defeated &&
      !cloudGolems[id]?.defeated &&
      localGolems[id]?.strikes === cloudGolems[id]?.strikes
    )
      compareNumber(localGolems[id]?.queued, cloudGolems[id]?.queued);
    compareFlag(localGolems[id]?.defeated, cloudGolems[id]?.defeated);
  }
  compareNumber(passLifetimeXp(local), passLifetimeXp(cloud));
  compareNumber(passLifetimeClaims(local), passLifetimeClaims(cloud));
  compareNumber(passLifetimePremium(local), passLifetimePremium(cloud));

  const localPending = local.pendingRoll;
  const cloudPending = cloud.pendingRoll;
  if (localPending && cloudPending) {
    if (
      localPending.id !== cloudPending.id ||
      localPending.number !== cloudPending.number
    ) {
      localAhead = true;
      cloudAhead = true;
    }
  } else if (localPending) {
    localAhead = true;
  } else if (cloudPending && !(localTally.rolls > cloudTally.rolls)) {
    cloudAhead = true;
  }

  if (localAhead && !cloudAhead) return "local";
  if (cloudAhead && !localAhead) return "cloud";
  return localAhead ? "incomparable" : "equal";
}

export function summarizeSaveProgress(progress) {
  const tally = allTimeTally(progress);
  return {
    username: String(progress?.profile?.username ?? "Player"),
    balance: safeAmount(progress?.balance),
    totalEarned: safeAmount(progress?.totalEarned),
    cycleEarnedEP: safeAmount(progress?.cycleEarnedEP),
    rebirths: safeAmount(progress?.rebirths),
    prestiges: safeAmount(progress?.ultraRebirths),
    rollbacks: safeAmount(progress?.rollbacks),
    freshStarts: safeAmount(progress?.freshStarts),
    surplusBanked: safeAmount(progress?.surplusBanked),
    rolls: safeAmount(tally.rolls),
    bestRollEP: safeAmount(tally.best?.ep),
    badges: new Set([
      ...uniqueIds(progress?.discovered),
      ...uniqueIds(tally.discovered),
    ]).size,
    upgrades: uniqueIds(progress?.owned).size,
    cosmetics: [...uniqueIds(progress?.owned)].filter((id) => {
      const item = productById.get(id);
      return item?.kind === "aura" || item?.passReward;
    }).length,
    skills: uniqueIds(progress?.skills).size,
    companions: uniqueIds(progress?.pets).size,
    pendingRoll: Boolean(progress?.pendingRoll),
    battlePass: {
      seasonId: String(progress?.battlePass?.seasonId ?? ""),
      xp: safeAmount(progress?.battlePass?.xp),
      level: passLevelForXp(safeAmount(progress?.battlePass?.xp)),
      premium: Boolean(progress?.battlePass?.premium),
      claimed: passLifetimeClaims(progress),
      archivedSeasons: Array.isArray(progress?.battlePass?.archive)
        ? progress.battlePass.archive.length
        : 0,
    },
  };
}

function choiceMessage(reason) {
  if (reason === "generation")
    return "These copies are from different reset generations but tie on durable progress. Choose one; the other stays saved in Settings.";
  if (reason === "mixed")
    return "Both copies have the same durable-progress score, but different parts of your progress. Choose one; the other stays saved in Settings.";
  if (reason === "profile")
    return "These are different profiles and cannot be combined. Choose one; the other stays saved in Settings.";
  if (reason === "tie")
    return "These copies contain the same progress but differ in other details. Choose one; the other stays saved in Settings.";
  if (reason === "changed")
    return "Your online copy changed while you were choosing, probably from another device. Review the latest copies and choose again; the other stays saved in Settings.";
  return "Each copy has different progress. Choose one; the other stays saved in Settings.";
}

function choiceRequiredOutcome({
  localProgress,
  cloudProgress,
  localSource,
  cloudExists,
  cloudSaveData,
  updatedAt,
  repairs = [],
  reason,
  comparison,
}) {
  const message = choiceMessage(reason);
  const canChooseLocal = Boolean(localProgress?.profile);
  return {
    progress: null,
    winner: "choice",
    comparison,
    choiceRequired: true,
    repairs,
    updatedAt,
    uploaded: false,
    notice: message,
    conflict: {
      reason,
      message,
      canChooseLocal,
      canChooseCloud: Boolean(cloudProgress?.profile),
      local: summarizeSaveProgress(localProgress ?? {}),
      cloud: summarizeSaveProgress(cloudProgress ?? {}),
      expectedLocalSource: localSource,
      expectedCloudExists: cloudExists,
      expectedCloudSaveData: cloudSaveData,
    },
  };
}

export function chooseSaveWinner(
  local,
  cloud,
  {
    allowLocal = true,
    decision = null,
    trusted = false,
    localAuthoritative = false,
  } = {},
) {
  if (!cloud) {
    return {
      progress: allowLocal ? local : null,
      winner: allowLocal && local?.profile ? "local" : "none",
      comparison: "no-cloud-save",
    };
  }
  const comparison = compareSaveRichness(local, cloud);
  if (!allowLocal || !local?.profile || !cloud?.profile)
    return { progress: cloud, winner: "cloud", comparison };

  const decided = decision === "local" || decision === "cloud";
  if (decided)
    return {
      progress: decision === "local" ? local : cloud,
      winner: decision,
      comparison,
      selectedByUser: true,
    };

  const sameLineage = local.profile.id === cloud.profile.id;
  if (!sameLineage)
    return {
      progress: null,
      winner: "choice",
      comparison: "incomparable",
      choiceReason: "profile",
    };

  if (localAuthoritative)
    return {
      progress: local,
      winner: "local",
      comparison,
      authoritativeRestore: true,
    };

  const epoch = compareSaveEpoch(local, cloud);
  if (epoch === "local" || epoch === "cloud")
    return {
      progress: epoch === "local" ? local : cloud,
      winner: epoch,
      comparison: "reset-progress",
      resetProgress: true,
      ...(trusted ? { trusted: true } : {}),
    };

  const richer = richerSaveCopy(local, cloud);
  if (richer) return trusted ? { ...richer, trusted: true } : richer;

  if (comparison === "local" || comparison === "cloud")
    return {
      progress: comparison === "local" ? local : cloud,
      winner: comparison,
      comparison,
      ...(trusted ? { trusted: true } : {}),
    };

  if (comparison === "equal") {
    if (sameSave(local, cloud))
      return { progress: cloud, winner: "cloud", comparison };
    return {
      progress: local,
      winner: "local",
      comparison,
      preferencesOnly: true,
      ...(trusted ? { trusted: true } : {}),
    };
  }

  return {
    progress: cloud,
    winner: "cloud",
    comparison: "progress-score-tie",
    progressScoreTie: true,
    ...(trusted ? { trusted: true } : {}),
  };
}

export function compareSaveScore(local, cloud) {
  const localScore = saveProgressScore(local);
  const cloudScore = saveProgressScore(cloud);
  const richer =
    localScore > cloudScore
      ? "local"
      : cloudScore > localScore
        ? "cloud"
        : "even";
  return { localScore, cloudScore, richer };
}

function richerSaveCopy(local, cloud) {
  if (!local?.profile || !cloud?.profile) return null;
  const { localScore, cloudScore, richer } = compareSaveScore(local, cloud);
  if (richer === "even") return null;
  return {
    progress: richer === "local" ? local : cloud,
    winner: richer,
    comparison: "richer-copy",
    richerCopy: true,
    localScore,
    cloudScore,
  };
}

function sameSave(left, right) {
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return false;
  }
}

function profileIdOfSource(source) {
  if (source == null) return null;
  try {
    const raw = typeof source === "string" ? source : JSON.stringify(source);
    if (!raw) return null;
    return parseAndRepairProgress(raw).progress?.profile?.id ?? null;
  } catch {
    return null;
  }
}

export function cloudConflictCloudChanged({
  expectedCloudExists,
  expectedCloudSaveData,
  cloudExists,
  cloudSaveData,
}) {
  return (
    typeof expectedCloudExists === "boolean" &&
    (cloudExists !== expectedCloudExists ||
      !sameSave(cloudSaveData ?? null, expectedCloudSaveData ?? null))
  );
}

export function cloudConflictVersionChanged({
  expectedCloudExists,
  expectedCloudSaveData,
  expectedLocalSource,
  cloudExists,
  cloudSaveData,
  localSource,
}) {
  const cloudChanged = cloudConflictCloudChanged({
    expectedCloudExists,
    expectedCloudSaveData,
    cloudExists,
    cloudSaveData,
  });
  const localChanged =
    typeof expectedLocalSource === "string" &&
    localSource !== expectedLocalSource;
  return cloudChanged || localChanged;
}

function writeRecoveryCopy(progress, storage, message, reason, ownerId = null) {
  const raw =
    typeof progress === "string" ? progress : JSON.stringify(progress);
  if (!writeCloudRecovery(raw, { storage, reason, ownerId }))
    throw new Error(message);
}

export function encodeCloudSave(progress) {
  const raw = JSON.stringify(progress);
  if (!isReadableSave(raw))
    throw new Error("The saved progress could not be opened.");
  const packed = packVaultSave(raw, { level: 6 });
  const bytes = new TextEncoder().encode(packed).byteLength;
  if (bytes > FIRESTORE_SAVE_LIMIT_BYTES)
    throw new Error(
      "This progress is too large to back up. Keep your copy on this device and contact support.",
    );
  return packed;
}

export function decodeCloudSave(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value !== "string")
    throw new Error(
      "This online save cannot be opened by this version of the game.",
    );
  const raw = unpackVaultSave(value);
  if (!isReadableSave(raw))
    throw new Error("This online save could not be opened. Try again later.");
  return JSON.parse(raw);
}

const PUBLIC_PROFILE_CLEANUP_ERROR = "public-profile-cleanup-unavailable";

function publicProfileCleanupError() {
  const error = new Error(
    "The public profile could not be safely verified or removed.",
  );
  error.code = PUBLIC_PROFILE_CLEANUP_ERROR;
  return error;
}

function requireFirestore() {
  if (!firebaseConfigured || !firestoreDb)
    throw new Error("Online backups aren’t available here.");
  return firestoreDb;
}

function timestampToIso(value) {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.toDate === "function") {
    try {
      return value.toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

function timestampToMillis(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value?.toMillis === "function") {
    try {
      return value.toMillis();
    } catch {
      return null;
    }
  }
  const parsed = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function profileSettingsRef(database, userId) {
  return doc(database, CLOUD_PROFILE_SETTINGS_COLLECTION, userId);
}

function profileNameRef(database, usernameKey) {
  return doc(database, CLOUD_PROFILE_NAME_COLLECTION, usernameKey);
}

function saveWriteLimitRef(database, userId) {
  return doc(database, CLOUD_SAVE_WRITE_LIMIT_COLLECTION, userId);
}

function publicProfileWriteLimitRef(database, userId) {
  return doc(database, CLOUD_PUBLIC_PROFILE_WRITE_LIMIT_COLLECTION, userId);
}

export function cloudProfileIdentity(settings, expectedUsername) {
  const expectedKey = publicProfileId(expectedUsername);
  const usernameKey =
    typeof settings?.username_key === "string" ? settings.username_key : null;
  const nameChangedAt = timestampToIso(settings?.username_changed_at);
  const avatarChangedAt = timestampToIso(settings?.avatar_changed_at);
  const nameChangedAtMs = timestampToMillis(settings?.username_changed_at);
  const avatarChangedAtMs = timestampToMillis(settings?.avatar_changed_at);
  return {
    reserved: Boolean(expectedKey && usernameKey === expectedKey),
    usernameKey,
    nameChangedAt,
    nameChangeAvailableAt:
      nameChangedAtMs == null
        ? null
        : new Date(
            nameChangedAtMs + CLOUD_PROFILE_RENAME_COOLDOWN_MS,
          ).toISOString(),
    avatarChangedAt,
    avatarChangeAvailableAt:
      avatarChangedAtMs == null
        ? null
        : new Date(
            avatarChangedAtMs + CLOUD_PROFILE_AVATAR_COOLDOWN_MS,
          ).toISOString(),
  };
}

function cloudProfileSettingsDocument({
  usernameKey,
  profileId,
  avatar,
  nameChangedAt = null,
  avatarChangedAt = null,
  updatedAt = serverTimestamp(),
}) {
  return {
    username_key: usernameKey,
    profile_id: profileId,
    username_changed_at: nameChangedAt,
    avatar: validAvatar(avatar) ? avatar : null,
    avatar_changed_at: avatarChangedAt,
    updated_at: updatedAt,
  };
}

const CLOUD_SAVE_WRITE_BUFFER_MS = 250;
const LOCAL_CLOUD_WRITE_STORAGE_KEY = "rngdle-cloud-write-at-v1";
const RECENT_WRITE_DENIAL_WINDOW_MS = 6_000;
const lastLocalCloudWriteByUser = new Map();
const lastLocalPublicWriteByUser = new Map();
const verifiedProfileReservations = new Map();

function monotonicNow() {
  return typeof performance !== "undefined" &&
    typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

function readStoredWriteTimestamp(userId, kind = "save") {
  try {
    const raw = globalThis.localStorage?.getItem(LOCAL_CLOUD_WRITE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const stamp = parsed?.[`${kind}:${userId}`];
    if (!Number.isFinite(stamp) || stamp <= 0) return 0;
    const now = Date.now();
    if (stamp > now + CLOUD_SAVE_WRITE_INTERVAL_MS) return 0;
    return stamp;
  } catch {
    return 0;
  }
}

function writeStoredWriteTimestamp(userId, kind = "save", at = Date.now()) {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return;
    let parsed = {};
    try {
      const raw = storage.getItem(LOCAL_CLOUD_WRITE_STORAGE_KEY);
      if (raw) {
        const loaded = JSON.parse(raw);
        if (loaded && typeof loaded === "object" && !Array.isArray(loaded))
          parsed = loaded;
      }
    } catch {}
    parsed[`${kind}:${userId}`] = at;
    const entries = Object.entries(parsed).slice(-8);
    storage.setItem(
      LOCAL_CLOUD_WRITE_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries)),
    );
  } catch {}
}

function recordLocalCloudWrite(userId, now = Date.now()) {
  if (!userId) return;
  lastLocalCloudWriteByUser.set(userId, monotonicNow());
  writeStoredWriteTimestamp(userId, "save", now);
}

function recordLocalPublicWrite(userId, now = Date.now()) {
  if (!userId) return;
  lastLocalPublicWriteByUser.set(userId, monotonicNow());
  writeStoredWriteTimestamp(userId, "public", now);
}

function hadRecentLocalWrite(userId, kind = "save") {
  if (!userId) return false;
  const map =
    kind === "public" ? lastLocalPublicWriteByUser : lastLocalCloudWriteByUser;
  const prevMono = map.get(userId);
  if (
    prevMono != null &&
    monotonicNow() - prevMono <= RECENT_WRITE_DENIAL_WINDOW_MS
  )
    return true;
  const prevStored = readStoredWriteTimestamp(userId, kind);
  return (
    prevStored > 0 && Date.now() - prevStored <= RECENT_WRITE_DENIAL_WINDOW_MS
  );
}

function localCloudWriteWaitMs(userId, kind = "save", now = Date.now()) {
  if (!userId) return 0;
  const windowMs = CLOUD_SAVE_WRITE_INTERVAL_MS + CLOUD_SAVE_WRITE_BUFFER_MS;
  const map =
    kind === "public" ? lastLocalPublicWriteByUser : lastLocalCloudWriteByUser;
  const previous = map.get(userId);
  const monoWait =
    previous == null
      ? 0
      : Math.max(0, Math.ceil(windowMs - (monotonicNow() - previous)));
  const stored = readStoredWriteTimestamp(userId, kind);
  const storedWait =
    stored > 0 ? Math.max(0, Math.ceil(windowMs - (now - stored))) : 0;
  return Math.max(monoWait, storedWait);
}

function clearVerifiedProfileReservation(userId) {
  if (!userId) return;
  for (const key of verifiedProfileReservations.keys()) {
    if (key.startsWith(`${userId}:`)) verifiedProfileReservations.delete(key);
  }
}

function cloudSaveWriteLimitDocument() {
  return { last_write_at: serverTimestamp() };
}

export function cloudSaveWriteWaitMs(limitData, now = Date.now()) {
  const lastWrite = timestampToMillis(limitData?.last_write_at);
  return lastWrite == null
    ? 0
    : Math.max(0, lastWrite + CLOUD_SAVE_WRITE_INTERVAL_MS - now);
}

// Firestore server timestamps can appear ahead of a device with a slow clock.
// Cap the wait and let a transaction retry resolve skew rather than blocking an account.
export function cappedCloudWriteWaitMs(
  limitData,
  { now = Date.now(), attempt = 0 } = {},
) {
  const lastWrite = timestampToMillis(limitData?.last_write_at);
  if (lastWrite == null) return 0;
  const raw = Math.max(0, lastWrite + CLOUD_SAVE_WRITE_INTERVAL_MS - now);
  if (raw === 0 || (attempt > 0 && lastWrite > now)) return 0;
  return Math.min(CLOUD_SAVE_WRITE_INTERVAL_MS, raw);
}

export async function cloudSaveWriteCooldownMs(userId, now = Date.now()) {
  if (!userId) return 0;
  const localWait = localCloudWriteWaitMs(userId, "save", now);
  const database = requireFirestore();
  const writeLimitReference = saveWriteLimitRef(database, userId);
  const snapshot = await getDoc(writeLimitReference);
  const serverWait = cappedCloudWriteWaitMs(
    snapshot.exists() ? snapshot.data() : null,
    { now },
  );
  return Math.max(
    localWait,
    serverWait > 0 ? serverWait + CLOUD_SAVE_WRITE_BUFFER_MS : 0,
  );
}

function isCloudWriteCooldownError(error) {
  return /wait a couple of seconds before (saving Cloud progress|updating the public profile|restoring Cloud progress)(?: again)?/i.test(
    String(error?.message ?? ""),
  );
}

function isTransientFirestoreError(error) {
  const code = String(error?.code ?? "")
    .split("/")
    .at(-1);
  return ["aborted", "unavailable", "deadline-exceeded", "cancelled"].includes(
    code,
  );
}

function isPermissionDeniedError(error) {
  const code = String(error?.code ?? "")
    .split("/")
    .at(-1);
  return code === "permission-denied";
}

async function runCloudTransaction(database, updateFunction, options = {}) {
  const userId = typeof options === "string" ? options : (options.userId ?? "");
  const kind = typeof options === "object" ? (options.kind ?? "save") : "save";
  const retryWriteLimitDenial =
    typeof options === "object" && options.retryWriteLimitDenial === true;
  let retries = 0;
  let denialRetried = false;
  while (true) {
    try {
      return await runTransaction(database, (transaction) =>
        updateFunction(transaction, retries),
      );
    } catch (error) {
      if (isCloudWriteCooldownError(error) && retries < 3) {
        retries += 1;
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            CLOUD_SAVE_WRITE_INTERVAL_MS +
              CLOUD_SAVE_WRITE_BUFFER_MS * (retries + 1),
          ),
        );
        continue;
      }
      if (isTransientFirestoreError(error) && retries < 3) {
        retries += 1;
        await new Promise((resolve) =>
          setTimeout(resolve, 350 * retries + Math.floor(Math.random() * 150)),
        );
        continue;
      }
      if (
        retryWriteLimitDenial &&
        !denialRetried &&
        isPermissionDeniedError(error) &&
        hadRecentLocalWrite(userId, kind)
      ) {
        denialRetried = true;
        retries += 1;
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            CLOUD_SAVE_WRITE_INTERVAL_MS + CLOUD_SAVE_WRITE_BUFFER_MS * 2,
          ),
        );
        continue;
      }
      throw error;
    }
  }
}

export async function readCloudSave(userId) {
  if (!userId) throw new Error("Sign in before loading online progress.");
  const database = requireFirestore();
  const snapshot = await getDoc(doc(database, CLOUD_SAVE_COLLECTION, userId));
  if (!snapshot.exists()) return null;
  const saved = snapshot.data();
  return {
    save_data: decodeCloudSave(saved?.save_data),
    updated_at: timestampToIso(saved?.updated_at),
  };
}

export async function createCloudProfile(userId, progress) {
  if (!userId) throw new Error("Sign in before creating an online profile.");
  if (!progress?.profile)
    throw new Error("Create a profile before saving online.");
  const usernameKey = publicProfileId(progress.profile.username);
  if (!usernameKey) throw new Error("Choose a valid Cloud profile name.");

  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const nameReference = profileNameRef(database, usernameKey);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  let savedProgress = null;
  let savedSaveData = null;

  await runCloudTransaction(
    database,
    async (transaction, attempt) => {
      const [saveSnapshot, settingsSnapshot, writeLimitSnapshot] =
        await Promise.all([
          transaction.get(saveReference),
          transaction.get(settingsReference),
          transaction.get(writeLimitReference),
        ]);
      if (saveSnapshot.exists())
        throw new Error("This Cloud account already has a game profile.");
      const waitMs = cappedCloudWriteWaitMs(
        writeLimitSnapshot.exists() ? writeLimitSnapshot.data() : null,
        { attempt },
      );
      if (waitMs > 0)
        throw new Error(
          "Wait a couple of seconds before saving Cloud progress again.",
        );

      const previousSettings = settingsSnapshot.exists()
        ? settingsSnapshot.data()
        : null;
      const previousNameKey = previousSettings?.username_key ?? null;
      const usernameChangedAt =
        previousNameKey === usernameKey
          ? (previousSettings?.username_changed_at ?? serverTimestamp())
          : serverTimestamp();
      const requestedAvatar = validAvatar(progress.profile.avatar)
        ? progress.profile.avatar
        : null;

      const avatar =
        requestedAvatar ??
        (validAvatar(previousSettings?.avatar)
          ? previousSettings.avatar
          : null);
      const avatarChangedAt =
        avatar === (previousSettings?.avatar ?? null)
          ? (previousSettings?.avatar_changed_at ?? null)
          : avatar
            ? serverTimestamp()
            : null;
      const profile = {
        ...progress.profile,
        username: usernameKey,
        ...(avatar ? { avatar } : {}),
      };
      if (!avatar) delete profile.avatar;
      savedProgress = { ...progress, profile };

      transaction.set(nameReference, {
        owner_uid: userId,
        profile_id: progress.profile.id,
      });
      transaction.set(
        settingsReference,
        cloudProfileSettingsDocument({
          usernameKey,
          profileId: progress.profile.id,
          avatar,
          nameChangedAt: usernameChangedAt,
          avatarChangedAt,
        }),
      );
      transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
      savedSaveData = encodeCloudSave(savedProgress);
      transaction.set(saveReference, {
        save_data: savedSaveData,
        updated_at: serverTimestamp(),
        public_profile_id: null,
        public_profile_enabled: false,
      });
    },
    { userId, retryWriteLimitDenial: true },
  );
  recordLocalCloudWrite(userId);
  clearVerifiedProfileReservation(userId);
  verifiedProfileReservations.set(
    `${userId}:${usernameKey}:${progress.profile.id}`,
    true,
  );

  const settingsSnapshot = await getDoc(settingsReference);
  return {
    progress: savedProgress ?? progress,
    saveData: savedSaveData,
    updatedAt: new Date().toISOString(),
    profileIdentity: cloudProfileIdentity(
      settingsSnapshot.exists() ? settingsSnapshot.data() : null,
      usernameKey,
    ),
  };
}

async function ensureCloudProfileSettings(userId, progress) {
  if (!userId || !progress?.profile)
    return { reserved: false, settings: null, profileIdentity: null };
  const usernameKey = publicProfileId(progress.profile.username);
  if (!usernameKey)
    return { reserved: false, settings: null, profileIdentity: null };

  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const nameReference = profileNameRef(database, usernameKey);
  const currentSnapshot = await getDoc(settingsReference);
  if (currentSnapshot.exists()) {
    const current = currentSnapshot.data();
    if (current.username_key && current.username_key !== usernameKey)
      return {
        reserved: false,
        settings: current,
        profileIdentity: cloudProfileIdentity(current, usernameKey),
      };
    const cacheKey = `${userId}:${usernameKey}:${progress.profile.id}`;
    if (
      current.username_key === usernameKey &&
      current.profile_id === progress.profile.id &&
      verifiedProfileReservations.get(cacheKey) === true
    ) {
      return {
        reserved: true,
        settings: current,
        profileIdentity: cloudProfileIdentity(current, usernameKey),
      };
    }

    try {
      await runCloudTransaction(database, async (transaction) => {
        const [settingsSnapshot, saveSnapshot] = await Promise.all([
          transaction.get(settingsReference),
          transaction.get(saveReference),
        ]);
        if (!settingsSnapshot.exists() || !saveSnapshot.exists())
          throw new Error("The online profile changed. Reload and try again.");
        const settings = settingsSnapshot.data();
        const remote = parseAndRepairProgress(
          JSON.stringify(decodeCloudSave(saveSnapshot.data().save_data)),
        ).progress;
        if (remote.profile?.id !== progress.profile.id)
          throw new Error("The online profile changed. Reload and try again.");
        if (settings.username_key && settings.username_key !== usernameKey)
          throw new Error(
            "This profile name no longer matches the online account.",
          );
        const identityChanged =
          settings.username_key !== usernameKey ||
          settings.profile_id !== progress.profile.id;
        if (identityChanged) {
          transaction.set(settingsReference, {
            ...settings,
            username_key: usernameKey,
            profile_id: progress.profile.id,
            username_changed_at:
              settings.username_key === usernameKey
                ? settings.username_changed_at
                : serverTimestamp(),
            updated_at: serverTimestamp(),
          });
        }
        transaction.set(nameReference, {
          owner_uid: userId,
          profile_id: progress.profile.id,
        });
      });
    } catch (error) {
      if (
        error?.code !== "permission-denied" &&
        error?.code !== "firestore/permission-denied"
      )
        throw error;
      const latest = await getDoc(settingsReference);
      const settings = latest.exists() ? latest.data() : current;
      return {
        reserved: false,
        settings,
        profileIdentity: {
          ...cloudProfileIdentity(settings, usernameKey),
          reserved: false,
          reservationBlocked: true,
        },
      };
    }
    const latest = await getDoc(settingsReference);
    const settings = latest.exists() ? latest.data() : current;
    const isReserved = settings.username_key === usernameKey;
    if (isReserved && settings.profile_id === progress.profile.id) {
      if (verifiedProfileReservations.size >= 32)
        verifiedProfileReservations.clear();
      verifiedProfileReservations.set(cacheKey, true);
    }
    return {
      reserved: isReserved,
      settings,
      profileIdentity: cloudProfileIdentity(settings, usernameKey),
    };
  }

  const tryCreateSettings = async (reserveName) => {
    let created = null;
    await runCloudTransaction(database, async (transaction) => {
      const [saveSnapshot, settingsSnapshot] = await Promise.all([
        transaction.get(saveReference),
        transaction.get(settingsReference),
      ]);
      if (settingsSnapshot.exists()) {
        created = settingsSnapshot.data();
        return;
      }
      if (!saveSnapshot.exists())
        throw new Error("The online profile changed. Reload and try again.");
      const remote = parseAndRepairProgress(
        JSON.stringify(decodeCloudSave(saveSnapshot.data().save_data)),
      ).progress;
      if (remote.profile?.id !== progress.profile.id)
        throw new Error("The online profile changed. Reload and try again.");
      const avatar = validAvatar(progress.profile.avatar)
        ? progress.profile.avatar
        : null;
      created = cloudProfileSettingsDocument({
        usernameKey: reserveName ? usernameKey : null,
        profileId: progress.profile.id,
        avatar,
        nameChangedAt: reserveName ? serverTimestamp() : null,
        avatarChangedAt: avatar ? serverTimestamp() : null,
      });
      transaction.set(settingsReference, created);
      if (reserveName)
        transaction.set(nameReference, {
          owner_uid: userId,
          profile_id: progress.profile.id,
        });
    });
    const latest = await getDoc(settingsReference);
    const settings = latest.exists() ? latest.data() : created;
    return {
      reserved: settings?.username_key === usernameKey,
      settings,
      profileIdentity: {
        ...cloudProfileIdentity(settings, usernameKey),
        ...(!reserveName && settings?.username_key !== usernameKey
          ? { reservationBlocked: true }
          : {}),
      },
    };
  };

  try {
    return await tryCreateSettings(true);
  } catch (error) {
    if (
      error?.code !== "permission-denied" &&
      error?.code !== "firestore/permission-denied"
    )
      throw error;

    return tryCreateSettings(false);
  }
}

// Recovers a Cloud account whose settings document never reserved its name
// (the first save landed while the claim write was denied). Only the
// name-reservation-only settings update can repair that state, and without it
// every publish attempt returned an unexplained conflict.
export async function reserveCloudProfileName(userId, progress) {
  if (!userId) throw new Error("Sign in before reserving a Cloud name.");
  if (!progress?.profile)
    throw new Error("Create a profile before reserving a Cloud name.");
  const usernameKey = publicProfileId(progress.profile.username);
  if (!usernameKey) throw new Error("Choose a valid Cloud profile name.");
  const profileId = progress.profile.id;
  if (typeof profileId !== "string" || !profileId)
    throw new Error("Choose a profile before reserving a Cloud name.");

  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const nameReference = profileNameRef(database, usernameKey);

  const reserve = () =>
    runCloudTransaction(database, async (transaction) => {
      const [settingsSnapshot, saveSnapshot] = await Promise.all([
        transaction.get(settingsReference),
        transaction.get(saveReference),
      ]);
      if (!settingsSnapshot.exists() || !saveSnapshot.exists())
        throw new Error("The online profile changed. Reload and try again.");
      const settings = settingsSnapshot.data();
      if (settings.profile_id !== profileId)
        throw new Error(
          "The online profile changed. Reload and try again before sharing it.",
        );
      if (settings.username_key === usernameKey) return;
      if (settings.username_key != null)
        throw new Error(
          "This Cloud account already reserved a different name. Choose that name or rename the profile.",
        );
      transaction.set(nameReference, {
        owner_uid: userId,
        profile_id: profileId,
      });
      transaction.set(settingsReference, {
        ...settings,
        username_key: usernameKey,
        username_changed_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    });

  try {
    await reserve();
  } catch (error) {
    const denied =
      error?.code === "permission-denied" ||
      error?.code === "firestore/permission-denied";
    if (!denied)
      throw new Error(
        "This Cloud profile name could not be reserved. Choose a different name and try again.",
      );
    const latest = await getDoc(settingsReference);
    const settings = latest.exists() ? latest.data() : null;
    if (settings?.username_key === usernameKey) return;
    throw new Error(
      "This Cloud profile name is already reserved by another account. Choose a different name before sharing it.",
    );
  }

  const latest = await getDoc(settingsReference);
  const settings = latest.exists() ? latest.data() : null;
  return { reserved: settings?.username_key === usernameKey, settings };
}

export async function writeCloudSave(userId, progress) {
  if (!userId) throw new Error("Sign in before backing up progress online.");
  if (!progress?.profile)
    throw new Error("Create a profile before saving online.");
  const database = requireFirestore();
  const reference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const existingSave = await getDoc(reference);
  if (!existingSave.exists())
    return (await createCloudProfile(userId, progress)).updatedAt;
  await ensureCloudProfileSettings(userId, progress);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  await runCloudTransaction(
    database,
    async (transaction, attempt) => {
      const [snapshot, writeLimitSnapshot] = await Promise.all([
        transaction.get(reference),
        transaction.get(writeLimitReference),
      ]);
      const waitMs = cappedCloudWriteWaitMs(
        writeLimitSnapshot.exists() ? writeLimitSnapshot.data() : null,
        { attempt },
      );
      if (waitMs > 0)
        throw new Error(
          "Wait a couple of seconds before saving Cloud progress again.",
        );
      const envelope = snapshot.exists() ? snapshot.data() : null;
      transaction.set(reference, {
        save_data: encodeCloudSave(progress),
        updated_at: serverTimestamp(),
        public_profile_id: envelope?.public_profile_id ?? null,
        public_profile_enabled: envelope?.public_profile_enabled === true,
      });
      transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
    },
    { userId, retryWriteLimitDenial: true },
  );
  recordLocalCloudWrite(userId);

  try {
    await publishPublicProfile(userId, progress);
  } catch {}
  return new Date().toISOString();
}

async function publishPublicProfile(
  userId,
  expectedProgress = null,
  { enable = null } = {},
) {
  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const profileWriteLimitReference = publicProfileWriteLimitRef(
    database,
    userId,
  );
  const saveSnapshot = await getDoc(saveReference);
  if (!saveSnapshot.exists())
    throw new Error(
      "Your progress changed before your public profile could be updated. Try again.",
    );
  const remoteProgress = parseAndRepairProgress(
    JSON.stringify(decodeCloudSave(saveSnapshot.data().save_data)),
  ).progress;
  const expected = expectedProgress ?? remoteProgress;
  const identity = await ensureCloudProfileSettings(userId, expected);
  const nextEnabled =
    typeof enable === "boolean"
      ? enable
      : saveSnapshot.data().public_profile_enabled === true;
  if (nextEnabled && !identity.reserved)
    return {
      enabled: saveSnapshot.data().public_profile_enabled === true,
      published: false,
      conflict: true,
      identityConflict: true,
      profileIdentity: identity.profileIdentity,
    };

  let published = false;
  let enabled = false;
  let conflict = false;
  let profileIdentity = identity.profileIdentity;
  let previousPublicProfile = null;
  let wroteSaveLimit = false;
  let wrotePublicLimit = false;
  const runPublishTransaction = (skipPreviousAliasReads = false) =>
    runCloudTransaction(
      database,
      async (transaction, attempt) => {
        wroteSaveLimit = false;
        wrotePublicLimit = false;
        const writeLimitReference = saveWriteLimitRef(database, userId);
        const [
          currentSave,
          settingsSnapshot,
          writeLimitSnapshot,
          profileWriteLimitSnapshot,
        ] = await Promise.all([
          transaction.get(saveReference),
          transaction.get(settingsReference),
          transaction.get(writeLimitReference),
          transaction.get(profileWriteLimitReference),
        ]);
        if (!currentSave.exists() || !settingsSnapshot.exists())
          throw new Error(
            "Your progress changed before your public profile could be updated. Try again.",
          );
        const envelope = currentSave.data();
        const settings = settingsSnapshot.data();
        const remote = parseAndRepairProgress(
          JSON.stringify(decodeCloudSave(envelope.save_data)),
        ).progress;
        if (expectedProgress && !sameSave(remote, expectedProgress))
          throw new Error(
            "Your progress changed before your public profile could be updated. Try again.",
          );
        enabled =
          typeof enable === "boolean"
            ? enable
            : envelope.public_profile_enabled === true;
        const currentNameKey = publicProfileId(remote.profile?.username);
        previousPublicProfile = {
          enabled: envelope.public_profile_enabled === true,
          id: publicProfileIdFromEnvelope(envelope) || currentNameKey,
        };
        const publicId = settings.username_key || currentNameKey;
        const identityMatches = Boolean(
          publicId &&
          settings.username_key === publicId &&
          settings.profile_id === remote.profile?.id &&
          currentNameKey === publicId,
        );
        profileIdentity = cloudProfileIdentity(settings, currentNameKey);
        if (enabled && !identityMatches) {
          conflict = true;
          return;
        }
        const publicProfile = identityMatches
          ? publicProfileDocument(userId, remote, new Date(), {
              avatar: settings.avatar,
            })
          : null;
        const previousId =
          publicProfileIdFromEnvelope(envelope) || currentNameKey;
        const shouldReadPrevious =
          enabled ||
          envelope.public_profile_enabled !== false ||
          Boolean(envelope.public_profile_id);
        const ids = [
          ...new Set(
            (enabled
              ? [...(skipPreviousAliasReads ? [] : [previousId]), publicId]
              : shouldReadPrevious && !skipPreviousAliasReads
                ? [previousId]
                : []
            ).filter(Boolean),
          ),
        ];
        const references = ids.map((id) =>
          doc(database, PUBLIC_PROFILE_COLLECTION, id),
        );
        const ownerReferences = ids.map((id) =>
          doc(database, PUBLIC_PROFILE_OWNER_COLLECTION, id),
        );
        const snapshots = await Promise.all(
          references.map((reference) => transaction.get(reference)),
        );
        const ownerSnapshots = await Promise.all(
          ownerReferences.map((reference) => transaction.get(reference)),
        );
        const snapshotFor = new Map(
          ids.map((id, index) => [id, snapshots[index]]),
        );
        const ownerSnapshotFor = new Map(
          ids.map((id, index) => [id, ownerSnapshots[index]]),
        );
        const publicSnapshot = snapshotFor.get(publicId);
        const previousSnapshot = previousId
          ? snapshotFor.get(previousId)
          : null;
        const currentOwnerSnapshot = ownerSnapshotFor.get(publicId);
        const targetHasArtifacts = Boolean(
          publicSnapshot?.exists() || currentOwnerSnapshot?.exists(),
        );
        const ownsCurrent =
          targetHasArtifacts &&
          publicAliasOwnedByUser({
            userId,
            profileSnapshot: publicSnapshot,
            ownerSnapshot: currentOwnerSnapshot,
            profileId: publicId,

            linkedToThisSave:
              identityMatches ||
              (envelope.public_profile_enabled === true &&
                envelope.public_profile_id === publicId),
          });

        published = enabled && (!targetHasArtifacts || ownsCurrent);
        conflict = enabled && !published;

        if (enabled && conflict) return;

        if (!enabled) {
          for (let index = 0; index < references.length; index++) {
            const id = ids[index];
            const ownerData = ownerSnapshots[index]?.exists()
              ? ownerSnapshots[index].data()
              : null;
            const linkedToThisSave =
              envelope.public_profile_enabled === true &&
              envelope.public_profile_id === id;
            const ownsAlias = publicAliasOwnedByUser({
              userId,
              profileSnapshot: snapshots[index],
              ownerSnapshot: ownerSnapshots[index],
              profileId: id,
              linkedToThisSave,
            });
            if (snapshots[index].exists() && ownsAlias)
              transaction.delete(references[index]);
            if (ownerData && ownsAlias)
              transaction.delete(ownerReferences[index]);
          }
        } else {
          if (
            !skipPreviousAliasReads &&
            previousId &&
            previousId !== publicId
          ) {
            const previousIndex = ids.indexOf(previousId);
            const ownsPreviousAlias = publicAliasOwnedByUser({
              userId,
              profileSnapshot: previousSnapshot,
              ownerSnapshot: ownerSnapshotFor.get(previousId),
              profileId: previousId,
              linkedToThisSave:
                envelope.public_profile_enabled === true &&
                envelope.public_profile_id === previousId,
            });
            if (previousSnapshot?.exists() && ownsPreviousAlias)
              transaction.delete(references[previousIndex]);
            if (ownerSnapshotFor.get(previousId)?.exists() && ownsPreviousAlias)
              transaction.delete(ownerReferences[previousIndex]);
          }
          const current = publicSnapshot?.exists()
            ? publicSnapshot.data()
            : null;
          const profileChanged =
            !current ||
            Object.prototype.hasOwnProperty.call(current, "owner_uid") ||
            current.username !== publicProfile.username ||
            current.username_key !== publicProfile.username_key ||
            JSON.stringify({ ...current.record, at: "" }) !==
              JSON.stringify({ ...publicProfile.record, at: "" });
          const currentOwner = ownerSnapshotFor.get(publicId);
          const ownerChanged =
            !currentOwner?.exists() ||
            currentOwner.data()?.owner_uid !== userId ||
            currentOwner.data()?.profile_id !== publicId;
          if (profileChanged || ownerChanged) {
            const profileWaitMs = cappedCloudWriteWaitMs(
              profileWriteLimitSnapshot.exists()
                ? profileWriteLimitSnapshot.data()
                : null,
              { attempt },
            );
            if (profileWaitMs > 0)
              throw new Error(
                "Wait a couple of seconds before updating the public profile again.",
              );
            if (profileChanged)
              transaction.set(references[ids.indexOf(publicId)], {
                ...publicProfile,
                updated_at: serverTimestamp(),
              });
            if (ownerChanged)
              transaction.set(ownerReferences[ids.indexOf(publicId)], {
                owner_uid: userId,
                profile_id: publicId,
              });
            transaction.set(
              profileWriteLimitReference,
              cloudSaveWriteLimitDocument(),
            );
            wrotePublicLimit = true;
          }
        }

        const nextPublicId = published ? publicId : null;
        if (
          envelope.public_profile_enabled !== enabled ||
          envelope.public_profile_id !== nextPublicId
        ) {
          const waitMs = cappedCloudWriteWaitMs(
            writeLimitSnapshot.exists() ? writeLimitSnapshot.data() : null,
            { attempt },
          );
          if (waitMs > 0)
            throw new Error(
              "Wait a couple of seconds before saving Cloud progress again.",
            );
          transaction.set(saveReference, {
            save_data: envelope.save_data,
            updated_at: serverTimestamp(),
            public_profile_id: nextPublicId,
            public_profile_enabled: enabled,
          });
          transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
          wroteSaveLimit = true;
        }
        profileIdentity = cloudProfileIdentity(settings, publicId);
      },
      { userId, retryWriteLimitDenial: true },
    );
  try {
    await runPublishTransaction(false);
  } catch (error) {
    if (
      error?.code !== "permission-denied" &&
      error?.code !== "firestore/permission-denied"
    )
      throw error;

    await runPublishTransaction(true);
  }
  if (wroteSaveLimit) recordLocalCloudWrite(userId);
  if (wrotePublicLimit) recordLocalPublicWrite(userId);
  return {
    enabled,
    published,
    conflict,
    profileIdentity,
    previousPublicProfile,
  };
}

export async function setCloudProfileVisibility(userId, enabled) {
  if (!userId) throw new Error("Sign in before changing profile visibility.");
  return publishPublicProfile(userId, null, { enable: enabled === true });
}

export async function renameCloudProfile(
  userId,
  expectedProgress,
  replacementProgress,
) {
  if (!userId)
    throw new Error("Sign in before changing your online profile name.");
  if (!expectedProgress?.profile || !replacementProgress?.profile)
    throw new Error("Create a profile before changing its name.");
  if (expectedProgress.profile.id !== replacementProgress.profile.id)
    throw new Error("Changing a profile name cannot change its stable ID.");

  const usernameKey = publicProfileId(replacementProgress.profile.username);
  if (!usernameKey) throw new Error("Choose a valid Cloud profile name.");
  const normalizedProgress = {
    ...replacementProgress,
    profile: { ...replacementProgress.profile, username: usernameKey },
  };
  const unchangedExceptName = JSON.parse(JSON.stringify(expectedProgress));
  unchangedExceptName.profile.username = normalizedProgress.profile.username;
  if (!sameSave(unchangedExceptName, normalizedProgress))
    throw new Error("A profile name change cannot replace game progress.");

  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  const profileWriteLimitReference = publicProfileWriteLimitRef(
    database,
    userId,
  );
  const initialSaveSnapshot = await getDoc(saveReference);
  if (!initialSaveSnapshot.exists()) {
    const created = await createCloudProfile(userId, normalizedProgress);
    return {
      enabled: false,
      published: false,
      renamed: true,
      profileIdentity: created.profileIdentity,
      progress: created.progress,
    };
  }
  let settingsSnapshot = await getDoc(settingsReference);
  if (!settingsSnapshot.exists()) {
    await ensureCloudProfileSettings(userId, expectedProgress);
    settingsSnapshot = await getDoc(settingsReference);
  }
  const initialSettings = settingsSnapshot.exists()
    ? settingsSnapshot.data()
    : null;
  if (!initialSettings)
    throw new Error("Choose a free Cloud profile name before sharing it.");
  const oldNameKey = initialSettings.username_key ?? null;
  const changingName = oldNameKey !== usernameKey;
  const lastNameChange = timestampToMillis(initialSettings.username_changed_at);
  if (
    changingName &&
    oldNameKey &&
    lastNameChange != null &&
    Date.now() < lastNameChange + CLOUD_PROFILE_RENAME_COOLDOWN_MS
  ) {
    const nextDate = new Date(
      lastNameChange + CLOUD_PROFILE_RENAME_COOLDOWN_MS,
    ).toLocaleString();
    throw new Error(
      `Cloud profile names can be changed once every 30 days. Try again after ${nextDate}.`,
    );
  }

  const newNameReference = profileNameRef(database, usernameKey);
  const oldNameReference = oldNameKey
    ? profileNameRef(database, oldNameKey)
    : null;
  let oldNameOwned = false;
  if (oldNameReference && oldNameKey !== usernameKey)
    try {
      const oldNameSnapshot = await getDoc(oldNameReference);
      oldNameOwned =
        oldNameSnapshot.exists() &&
        oldNameSnapshot.data()?.owner_uid === userId;
    } catch {}
  const newPublicReference = doc(
    database,
    PUBLIC_PROFILE_COLLECTION,
    usernameKey,
  );
  const newOwnerReference = doc(
    database,
    PUBLIC_PROFILE_OWNER_COLLECTION,
    usernameKey,
  );
  let enabled = false;
  let published = false;
  let renamed = false;
  const runRenameTransaction = (skipPreviousAliasReads = false) =>
    runCloudTransaction(
      database,
      async (transaction, attempt) => {
        enabled = false;
        published = false;
        renamed = false;
        const [
          saveSnapshot,
          currentSettingsSnapshot,
          writeLimitSnapshot,
          profileWriteLimitSnapshot,
        ] = await Promise.all([
          transaction.get(saveReference),
          transaction.get(settingsReference),
          transaction.get(writeLimitReference),
          transaction.get(profileWriteLimitReference),
        ]);
        if (!saveSnapshot.exists() || !currentSettingsSnapshot.exists())
          throw new Error("The online profile changed. No name was changed.");
        const envelope = saveSnapshot.data();
        const settings = currentSettingsSnapshot.data();
        const remote = parseAndRepairProgress(
          JSON.stringify(decodeCloudSave(envelope.save_data)),
        ).progress;
        if (
          remote.profile?.id !== expectedProgress.profile.id ||
          !sameSave(remote, expectedProgress)
        )
          throw new Error(
            "Your progress changed on another device. No name was changed; reload and try again.",
          );
        if (
          settings.profile_id !== remote.profile.id ||
          (settings.username_key &&
            settings.username_key !== publicProfileId(remote.profile.username))
        )
          throw new Error(
            "The Cloud profile identity changed. Reload before renaming it.",
          );

        enabled = envelope.public_profile_enabled === true;
        const previousPublicId =
          publicProfileIdFromEnvelope(envelope) ||
          publicProfileId(remote.profile.username);
        const previousPublicReference = enabled
          ? doc(database, PUBLIC_PROFILE_COLLECTION, previousPublicId)
          : null;
        const previousOwnerReference = enabled
          ? doc(database, PUBLIC_PROFILE_OWNER_COLLECTION, previousPublicId)
          : null;
        let previousPublicSnapshot = null;
        let previousOwnerSnapshot = null;
        if (enabled && !skipPreviousAliasReads)
          [previousPublicSnapshot, previousOwnerSnapshot] = await Promise.all([
            transaction.get(previousPublicReference),
            transaction.get(previousOwnerReference),
          ]);

        const waitMs = cappedCloudWriteWaitMs(
          writeLimitSnapshot.exists() ? writeLimitSnapshot.data() : null,
          { attempt },
        );
        if (waitMs > 0)
          throw new Error(
            "Wait a couple of seconds before saving Cloud progress again.",
          );

        const settingsAfter = {
          ...settings,
          username_key: usernameKey,
          profile_id: normalizedProgress.profile.id,
          username_changed_at: changingName
            ? serverTimestamp()
            : settings.username_changed_at,
          updated_at: serverTimestamp(),
        };
        transaction.set(settingsReference, settingsAfter);
        transaction.set(newNameReference, {
          owner_uid: userId,
          profile_id: normalizedProgress.profile.id,
        });
        if (oldNameReference && oldNameKey !== usernameKey && oldNameOwned)
          transaction.delete(oldNameReference);

        if (enabled) {
          const profileWaitMs = cappedCloudWriteWaitMs(
            profileWriteLimitSnapshot.exists()
              ? profileWriteLimitSnapshot.data()
              : null,
            { attempt },
          );
          if (profileWaitMs > 0)
            throw new Error(
              "Wait a couple of seconds before updating the public profile again.",
            );
          const nextPublic = publicProfileDocument(
            userId,
            normalizedProgress,
            new Date(),
            { avatar: settings.avatar },
          );
          if (
            !skipPreviousAliasReads &&
            previousPublicId &&
            previousPublicId !== usernameKey
          ) {
            const ownsPreviousAlias = publicAliasOwnedByUser({
              userId,
              profileSnapshot: previousPublicSnapshot,
              ownerSnapshot: previousOwnerSnapshot,
              profileId: previousPublicId,
              linkedToThisSave: envelope.public_profile_id === previousPublicId,
            });
            if (previousPublicSnapshot?.exists() && ownsPreviousAlias)
              transaction.delete(previousPublicReference);
            if (previousOwnerSnapshot?.exists() && ownsPreviousAlias)
              transaction.delete(previousOwnerReference);
          }
          transaction.set(newPublicReference, {
            ...nextPublic,
            updated_at: serverTimestamp(),
          });
          transaction.set(newOwnerReference, {
            owner_uid: userId,
            profile_id: usernameKey,
          });
          transaction.set(
            profileWriteLimitReference,
            cloudSaveWriteLimitDocument(),
          );
          published = true;
        }

        transaction.set(saveReference, {
          save_data: encodeCloudSave(normalizedProgress),
          updated_at: serverTimestamp(),
          public_profile_id: enabled ? usernameKey : null,
          public_profile_enabled: enabled,
        });
        transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
        renamed = true;
      },
      { userId, retryWriteLimitDenial: true },
    );
  try {
    await runRenameTransaction(false);
  } catch (error) {
    if (
      error?.code !== "permission-denied" &&
      error?.code !== "firestore/permission-denied"
    )
      throw error;

    await runRenameTransaction(true);
  }
  if (renamed) {
    recordLocalCloudWrite(userId);
    clearVerifiedProfileReservation(userId);
    verifiedProfileReservations.set(
      `${userId}:${usernameKey}:${normalizedProgress.profile.id}`,
      true,
    );
  }
  if (published) recordLocalPublicWrite(userId);

  const latestSettings = await getDoc(settingsReference);
  return {
    enabled,
    published,
    renamed,
    profileIdentity: cloudProfileIdentity(
      latestSettings.exists() ? latestSettings.data() : null,
      usernameKey,
    ),
    progress: normalizedProgress,
  };
}

export async function updateCloudProfileAvatar(
  userId,
  expectedProgress,
  replacementProgress,
) {
  if (!userId)
    throw new Error("Sign in before changing your Cloud profile logo.");
  if (!expectedProgress?.profile || !replacementProgress?.profile)
    throw new Error("Create a profile before changing its logo.");
  if (expectedProgress.profile.id !== replacementProgress.profile.id)
    throw new Error("A logo change cannot change the profile ID.");
  const expectedWithoutAvatar = JSON.parse(JSON.stringify(expectedProgress));
  const replacementWithoutAvatar = JSON.parse(
    JSON.stringify(replacementProgress),
  );
  delete expectedWithoutAvatar.profile.avatar;
  delete replacementWithoutAvatar.profile.avatar;
  if (!sameSave(expectedWithoutAvatar, replacementWithoutAvatar))
    throw new Error("A logo change cannot replace game progress.");

  const avatar = validAvatar(replacementProgress.profile.avatar)
    ? replacementProgress.profile.avatar
    : null;
  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  const profileWriteLimitReference = publicProfileWriteLimitRef(
    database,
    userId,
  );
  const previewSettings = await getDoc(settingsReference);
  if (!previewSettings.exists() || !previewSettings.data().username_key)
    throw new Error(
      "Choose a free Cloud profile name before changing its logo.",
    );
  const preview = previewSettings.data();
  if (avatar !== (preview.avatar ?? null)) {
    const lastChange = timestampToMillis(preview.avatar_changed_at);
    if (
      lastChange != null &&
      Date.now() < lastChange + CLOUD_PROFILE_AVATAR_COOLDOWN_MS
    ) {
      const nextDate = new Date(
        lastChange + CLOUD_PROFILE_AVATAR_COOLDOWN_MS,
      ).toLocaleString();
      throw new Error(
        `Cloud profile logos can be changed once every 7 days. Try again after ${nextDate}.`,
      );
    }
  }

  let enabled = false;
  let profileIdentity = null;
  await runCloudTransaction(
    database,
    async (transaction, attempt) => {
      const [
        saveSnapshot,
        settingsSnapshot,
        writeLimitSnapshot,
        profileWriteLimitSnapshot,
      ] = await Promise.all([
        transaction.get(saveReference),
        transaction.get(settingsReference),
        transaction.get(writeLimitReference),
        transaction.get(profileWriteLimitReference),
      ]);
      if (!saveSnapshot.exists() || !settingsSnapshot.exists())
        throw new Error("The Cloud profile changed. No logo was changed.");
      const envelope = saveSnapshot.data();
      const settings = settingsSnapshot.data();
      const remote = parseAndRepairProgress(
        JSON.stringify(decodeCloudSave(envelope.save_data)),
      ).progress;
      if (
        remote.profile?.id !== expectedProgress.profile.id ||
        !sameSave(remote, expectedProgress)
      )
        throw new Error(
          "Your progress changed on another device. No logo was changed; reload and try again.",
        );
      if (
        !settings.username_key ||
        settings.profile_id !== remote.profile.id ||
        settings.username_key !== publicProfileId(remote.profile.username)
      )
        throw new Error(
          "Choose a free Cloud profile name before changing its logo.",
        );

      enabled = envelope.public_profile_enabled === true;
      const changed = avatar !== (settings.avatar ?? null);
      const nextSettings = {
        ...settings,
        avatar,
        avatar_changed_at: changed
          ? serverTimestamp()
          : settings.avatar_changed_at,
        updated_at: serverTimestamp(),
      };
      const waitMs = cappedCloudWriteWaitMs(
        writeLimitSnapshot.exists() ? writeLimitSnapshot.data() : null,
        { attempt },
      );
      if (waitMs > 0)
        throw new Error(
          "Wait a couple of seconds before saving Cloud progress again.",
        );

      if (enabled) {
        const profileWaitMs = cappedCloudWriteWaitMs(
          profileWriteLimitSnapshot.exists()
            ? profileWriteLimitSnapshot.data()
            : null,
          { attempt },
        );
        if (profileWaitMs > 0)
          throw new Error(
            "Wait a couple of seconds before updating the public profile again.",
          );
        const profileId = envelope.public_profile_id;
        if (profileId !== settings.username_key)
          throw new Error(
            "The public profile alias changed. Reload before changing its logo.",
          );
        const profileReference = doc(
          database,
          PUBLIC_PROFILE_COLLECTION,
          profileId,
        );
        const ownerReference = doc(
          database,
          PUBLIC_PROFILE_OWNER_COLLECTION,
          profileId,
        );
        const [profileSnapshot, ownerSnapshot] = await Promise.all([
          transaction.get(profileReference),
          transaction.get(ownerReference),
        ]);
        if (
          profileSnapshot.exists() &&
          profileSnapshot.data()?.owner_uid !== userId &&
          (!ownerSnapshot.exists() ||
            ownerSnapshot.data()?.owner_uid !== userId)
        )
          throw new Error(
            "The public profile could not be safely verified. No logo was changed.",
          );
        const publicProfile = publicProfileDocument(
          userId,
          replacementProgress,
          new Date(),
          { avatar },
        );
        transaction.set(profileReference, {
          ...publicProfile,
          updated_at: serverTimestamp(),
        });
        transaction.set(ownerReference, {
          owner_uid: userId,
          profile_id: profileId,
        });
        transaction.set(
          profileWriteLimitReference,
          cloudSaveWriteLimitDocument(),
        );
      }

      transaction.set(settingsReference, nextSettings);
      transaction.set(saveReference, {
        save_data: encodeCloudSave(replacementProgress),
        updated_at: serverTimestamp(),
        public_profile_id: envelope.public_profile_id ?? null,
        public_profile_enabled: enabled,
      });
      transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
      profileIdentity = cloudProfileIdentity(
        nextSettings,
        settings.username_key,
      );
    },
    { userId, retryWriteLimitDenial: true },
  );
  recordLocalCloudWrite(userId);
  if (enabled) recordLocalPublicWrite(userId);
  return { enabled, profileIdentity };
}

function publicProfileIdFromEnvelope(envelope) {
  return publicProfileId(envelope?.public_profile_id);
}

export function isPublicAliasOwnedByUser({
  userId,
  profile,
  owner,
  profileId,
  linkedToThisSave = false,
}) {
  if (owner)
    return owner.owner_uid === userId && owner.profile_id === profileId;
  if (typeof profile?.owner_uid === "string")
    return profile.owner_uid === userId;
  return Boolean(profile && linkedToThisSave);
}

function publicAliasOwnedByUser({
  userId,
  profileSnapshot,
  ownerSnapshot,
  profileId,
  linkedToThisSave = false,
}) {
  return isPublicAliasOwnedByUser({
    userId,
    profile: profileSnapshot?.exists() ? profileSnapshot.data() : null,
    owner: ownerSnapshot?.exists() ? ownerSnapshot.data() : null,
    profileId,
    linkedToThisSave,
  });
}

export function mayUseLocalSaveForCloudUser(userId, localOwner, cloudExists) {
  if (typeof userId !== "string" || !userId) return false;
  return localOwner === userId || (!cloudExists && localOwner == null);
}

export function restoredSaveOwner({
  copyOwner,
  userId = null,
  authReady = false,
  cloudReady = false,
  cloudUserId = null,
  cloudStatus = "",
} = {}) {
  if (!authReady) return { ok: false, reason: "auth-not-ready" };
  if (!userId)
    return {
      ok: true,
      ownerId: copyOwner === undefined ? UNKNOWN_CLOUD_OWNER : copyOwner,
    };
  if (!cloudReady || cloudUserId !== userId)
    return { ok: false, reason: "cloud-not-ready" };
  if (copyOwner === userId) return { ok: true, ownerId: userId };
  if (copyOwner == null && cloudStatus === "empty")
    return { ok: true, ownerId: userId, imported: true };
  return { ok: false, reason: "different-account" };
}

export async function reconcileCloudSave(
  userId,
  localCandidate,
  {
    allowLocal = true,
    storage,
    localOwner = null,
    decision = null,
    expectedCloudExists,
    expectedCloudSaveData,
    expectedLocalSource,
  } = {},
) {
  if (!userId)
    throw new Error("Sign in before choosing between saved progress.");
  const database = requireFirestore();
  const reference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  const candidateSource =
    typeof localCandidate === "string"
      ? localCandidate
      : localCandidate
        ? JSON.stringify(localCandidate)
        : null;
  const candidateParsed = candidateSource
    ? parseAndRepairProgress(candidateSource)
    : null;
  const candidateProgress = candidateParsed?.progress ?? null;
  const hasExpectedVersion = typeof expectedCloudExists === "boolean";
  let preflightSaveSnapshot = null;
  if (
    !hasExpectedVersion &&
    allowLocal &&
    candidateProgress?.profile &&
    mayUseLocalSaveForCloudUser(userId, localOwner, false)
  ) {
    const existingSave = await getDoc(reference);
    preflightSaveSnapshot = existingSave;
    if (!existingSave.exists()) {
      let created = null;
      let creationError = null;
      try {
        created = await createCloudProfile(userId, candidateProgress);
      } catch (error) {
        creationError = error;
        if (error?.message?.includes("Wait a couple of seconds")) {
          await new Promise((resolve) =>
            setTimeout(resolve, CLOUD_SAVE_WRITE_INTERVAL_MS + 50),
          );
          try {
            created = await createCloudProfile(userId, candidateProgress);
            creationError = null;
          } catch (retryError) {
            creationError = retryError;
          }
        }
      }
      if (created) {
        if (created.saveData)
          writeCloudSyncMark(
            userId,
            {
              saveHash: cloudSaveFingerprint(created.saveData),
              profileId: created.progress.profile.id,
              usernameKey: publicProfileId(created.progress.profile.username),
            },
            storage,
          );
        return {
          progress: created.progress,
          winner: "local",
          comparison: "no-cloud-save",
          repairs: candidateParsed?.repairs ?? [],
          updatedAt: created.updatedAt,
          uploaded: true,
          publicProfilePublished: false,
          publicProfileEnabled: false,
          profileIdentity: created.profileIdentity,
          notice:
            "Your existing progress on this device was added to this online account. Public sharing remains off.",
        };
      }
      if (
        creationError?.message?.includes(
          "This Cloud account already has a game profile",
        )
      ) {
      } else if (
        creationError?.code === "permission-denied" ||
        creationError?.code === "firestore/permission-denied"
      ) {
        const settingsSnapshot = await getDoc(
          profileSettingsRef(database, userId),
        );
        return {
          progress: candidateProgress,
          winner: "local",
          comparison: "no-cloud-save",
          repairs: candidateParsed?.repairs ?? [],
          updatedAt: null,
          uploaded: false,
          publicProfilePublished: false,
          publicProfileEnabled: false,
          profileIdentity: {
            ...cloudProfileIdentity(
              settingsSnapshot.exists() ? settingsSnapshot.data() : null,
              candidateProgress.profile.username,
            ),
            reserved: false,
          },
          needsCloudName: true,
          notice:
            "Your progress is safe on this device, but its name could not be reserved for this Cloud account. Choose an available name or wait for the account’s rename cooldown before backing it up online.",
        };
      } else {
        throw creationError;
      }
    }
  }

  if (expectedCloudExists !== false) {
    const settingsPreflightSave =
      preflightSaveSnapshot ?? (await getDoc(reference));
    if (settingsPreflightSave.exists()) {
      const existingProgress = parseAndRepairProgress(
        JSON.stringify(decodeCloudSave(settingsPreflightSave.data().save_data)),
      ).progress;
      if (existingProgress.profile)
        await ensureCloudProfileSettings(userId, existingProgress);
    }
  }

  let outcome = null;

  let servedCloudSaveData = null;
  let servedProfileId = null;

  await runCloudTransaction(
    database,
    async (transaction, attempt) => {
      const [snapshot, writeLimitSnapshot, settingsSnapshot] =
        await Promise.all([
          transaction.get(reference),
          transaction.get(writeLimitReference),
          transaction.get(settingsReference),
        ]);
      const remoteEnvelope = snapshot.exists() ? snapshot.data() : null;
      const remoteRaw = remoteEnvelope
        ? decodeCloudSave(remoteEnvelope.save_data)
        : null;
      const candidateSource =
        typeof localCandidate === "string"
          ? localCandidate
          : localCandidate
            ? JSON.stringify(localCandidate)
            : null;
      const remoteSource = remoteRaw ? JSON.stringify(remoteRaw) : null;
      const candidateParsed = candidateSource
        ? parseAndRepairProgress(candidateSource)
        : null;
      const candidateProgress = candidateParsed?.progress ?? null;
      const cloudExists = snapshot.exists();
      const localEligible = mayUseLocalSaveForCloudUser(
        userId,
        localOwner,
        cloudExists,
      );
      const localSource = localEligible ? candidateSource : null;
      const localParsed = localEligible ? candidateParsed : null;
      const remoteParsed = remoteSource
        ? parseAndRepairProgress(remoteSource)
        : null;
      const localProgress = localParsed?.progress ?? null;
      const remoteProgress = remoteParsed?.progress ?? null;
      if (remoteProgress && !remoteProgress.profile)
        throw new Error(
          "This online account does not have a game profile yet.",
        );

      const cloudSaveData = remoteEnvelope?.save_data ?? null;
      if (!localEligible && candidateProgress?.profile) {
        writeRecoveryCopy(
          candidateSource,
          storage,
          "The unowned device copy could not be saved for recovery. The online progress was not changed.",
          "An unowned local copy was kept aside because this online account already has a save.",
          localOwner,
        );
      }
      const cloudSaveDataString =
        typeof cloudSaveData === "string"
          ? cloudSaveData
          : cloudSaveData == null
            ? ""
            : JSON.stringify(cloudSaveData);
      const expectedWasProvided = typeof expectedCloudExists === "boolean";

      const cloudMoved = cloudConflictCloudChanged({
        expectedCloudExists,
        expectedCloudSaveData,
        cloudExists,
        cloudSaveData,
      });
      const localStillSameProfile =
        typeof expectedLocalSource !== "string" ||
        profileIdOfSource(expectedLocalSource) ===
          (localProgress?.profile?.id ?? null);
      if (expectedWasProvided && (cloudMoved || !localStillSameProfile)) {
        outcome = choiceRequiredOutcome({
          localProgress,
          cloudProgress: remoteProgress,
          localSource,
          cloudExists,
          cloudSaveData,
          updatedAt: timestampToIso(remoteEnvelope?.updated_at),
          reason: "changed",
          comparison: "changed",
        });
        return;
      }

      const { trusted, localAuthoritative } = cloudSyncTrust({
        mark: cloudAccountOwnsLocalSave(userId, localOwner)
          ? readCloudSyncMark(userId, storage)
          : null,
        cloudExists,
        cloudSaveData: cloudSaveDataString,
        cloudProfileId: remoteProgress?.profile?.id ?? null,
      });

      const choice = chooseSaveWinner(localProgress, remoteProgress, {
        allowLocal,
        decision,
        trusted,
        localAuthoritative,
      });
      if (choice.winner === "choice") {
        outcome = choiceRequiredOutcome({
          localProgress,
          cloudProgress: remoteProgress,
          localSource,
          cloudExists,
          cloudSaveData,
          updatedAt: timestampToIso(remoteEnvelope?.updated_at),
          repairs: localParsed?.repairs ?? [],
          reason: choice.choiceReason,
          comparison: choice.comparison,
        });
        return;
      }
      let selected = choice.progress;
      const accountSettings = settingsSnapshot.exists()
        ? settingsSnapshot.data()
        : null;
      const reservedAccountName = accountSettings?.username_key ?? null;
      if (
        selected?.profile &&
        typeof reservedAccountName === "string" &&
        publicProfileId(selected.profile.username) !== reservedAccountName
      ) {
        selected = {
          ...selected,
          profile: { ...selected.profile, username: reservedAccountName },
        };
      }
      if (!selected?.profile && !remoteProgress?.profile) {
        outcome = {
          progress: allowLocal
            ? (localProgress ?? remoteProgress ?? localCandidate ?? null)
            : (remoteProgress ?? null),
          winner: "none",
          comparison: choice.comparison,
          repairs: localParsed?.repairs ?? [],
          updatedAt: timestampToIso(remoteEnvelope?.updated_at),
          uploaded: false,
          notice: "",
        };
        return;
      }
      if (!selected?.profile && remoteProgress?.profile)
        selected = remoteProgress;
      if (!selected?.profile)
        throw new Error(
          "This copy does not include a game profile. Choose another copy.",
        );

      if (choice.winner === "local" && remoteRaw) {
        writeRecoveryCopy(
          remoteRaw,
          storage,
          "The previous online copy could not be saved for recovery. Nothing was overwritten.",
          choice.selectedByUser
            ? "Online copy set aside after you chose progress from this device."
            : "Online copy set aside before progress from this device was saved online.",
          userId,
        );
      } else if (
        choice.winner === "cloud" &&
        localProgress?.profile &&
        !sameSave(localProgress, remoteProgress)
      ) {
        writeRecoveryCopy(
          localProgress,
          storage,
          "The copy on this device could not be saved for recovery. The online progress was not applied.",
          choice.selectedByUser
            ? "Device copy set aside after you chose the online progress."
            : "Device copy set aside when the online progress was kept.",
          localOwner,
        );
      }

      const previous =
        choice.winner === "local" ? remoteProgress : localProgress;
      selected = preservePermanentCosmetics(previous, selected);

      const shouldUpload =
        !remoteProgress || !sameSave(selected, remoteProgress);
      if (shouldUpload && !accountSettings)
        throw new Error(
          "Cloud account settings could not be repaired. Your online save was not changed.",
        );
      const settingsNeedProfileIdUpdate = Boolean(
        accountSettings && accountSettings.profile_id !== selected.profile.id,
      );

      const previousPublicId =
        remoteEnvelope?.public_profile_enabled === true &&
        typeof remoteEnvelope.public_profile_id === "string"
          ? remoteEnvelope.public_profile_id
          : null;

      const unpublishOnRebind = Boolean(
        shouldUpload && settingsNeedProfileIdUpdate && previousPublicId,
      );
      let previousPublicArtifacts = [null, null];
      if (unpublishOnRebind)
        previousPublicArtifacts = await Promise.all([
          transaction.get(
            doc(database, PUBLIC_PROFILE_COLLECTION, previousPublicId),
          ),
          transaction.get(
            doc(database, PUBLIC_PROFILE_OWNER_COLLECTION, previousPublicId),
          ),
        ]);
      const nextPublicProfileId = unpublishOnRebind
        ? null
        : (remoteEnvelope?.public_profile_id ?? null);
      const nextPublicProfileEnabled = unpublishOnRebind
        ? false
        : remoteEnvelope?.public_profile_enabled === true;
      if (unpublishOnRebind) {
        const [publicSnapshot, ownerSnapshot] = previousPublicArtifacts;
        const ownerData = ownerSnapshot?.exists() ? ownerSnapshot.data() : null;
        const publicData = publicSnapshot?.exists()
          ? publicSnapshot.data()
          : null;
        const ownsAlias = isPublicAliasOwnedByUser({
          userId,
          profile: publicData,
          owner: ownerData,
          profileId: previousPublicId,
          linkedToThisSave:
            remoteEnvelope?.public_profile_id === previousPublicId,
        });
        if ((publicData || ownerData) && !ownsAlias)
          throw new Error(
            "This Cloud profile’s public link belongs to another account. Nothing was changed; turn public sharing off there first.",
          );
        if (publicSnapshot?.exists())
          transaction.delete(
            doc(database, PUBLIC_PROFILE_COLLECTION, previousPublicId),
          );
        if (ownerSnapshot?.exists())
          transaction.delete(
            doc(database, PUBLIC_PROFILE_OWNER_COLLECTION, previousPublicId),
          );
      }
      if (settingsNeedProfileIdUpdate) {
        if (typeof accountSettings.username_key === "string")
          transaction.set(
            profileNameRef(database, accountSettings.username_key),
            {
              owner_uid: userId,
              profile_id: selected.profile.id,
            },
          );
        transaction.set(settingsReference, {
          ...accountSettings,
          profile_id: selected.profile.id,
          updated_at: serverTimestamp(),
        });
      }
      let uploadedSaveData = null;
      if (shouldUpload) {
        const waitMs = cappedCloudWriteWaitMs(
          writeLimitSnapshot.exists() ? writeLimitSnapshot.data() : null,
          { attempt },
        );
        if (waitMs > 0)
          throw new Error(
            "Wait a couple of seconds before saving Cloud progress again.",
          );
        uploadedSaveData = encodeCloudSave(selected);
        transaction.set(reference, {
          save_data: uploadedSaveData,
          updated_at: serverTimestamp(),

          public_profile_id: nextPublicProfileId,
          public_profile_enabled: nextPublicProfileEnabled,
        });
        transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
      }

      servedCloudSaveData = uploadedSaveData ?? cloudSaveDataString;
      servedProfileId = selected.profile?.id ?? null;

      let notice = "";
      if (
        choice.selectedByUser &&
        localProgress?.profile &&
        remoteProgress?.profile
      ) {
        notice =
          choice.winner === "local"
            ? "You chose progress from this device. The online copy is saved in Settings."
            : "You chose the online progress. The device copy is saved in Settings.";
      } else if (choice.progressScoreTie) {
        notice =
          "The copies had equal progress scores, so the online copy was kept. The device copy is saved in Settings.";
      } else if (choice.resetProgress) {
        notice =
          choice.winner === "local"
            ? "This device's later reset progress was kept. The previous online copy is saved in Settings."
            : "The online copy's later reset progress was kept. The previous device copy is saved in Settings.";
      } else if (choice.richerCopy) {
        notice =
          choice.winner === "local"
            ? "This device holds more progress, so it was backed up online. The other copy is saved in Settings."
            : "The online copy holds more progress, so it was loaded. The other copy is saved in Settings.";
      } else if (choice.trusted || choice.preferencesOnly) {
        notice =
          choice.trusted &&
          choice.winner === "cloud" &&
          localProgress?.profile &&
          !sameSave(localProgress, remoteProgress)
            ? "The online copy had newer progress, so it was loaded. This device's previous copy is saved in Settings."
            : "";
      } else if (choice.winner === "local" && remoteProgress) {
        notice =
          "This device had more progress, so it was backed up online. The previous online copy is saved in Settings.";
      } else if (
        choice.winner === "cloud" &&
        localProgress?.profile &&
        !sameSave(localProgress, remoteProgress)
      ) {
        notice =
          "The online progress was ahead. The previous device copy is saved in Settings.";
      } else if (choice.winner === "local" && !remoteProgress) {
        notice =
          "Your existing progress on this device was added to this online account.";
      }
      if (unpublishOnRebind)
        notice = [
          notice,
          "Public sharing was turned off because the two copies came from different game profiles. You can turn it on again from your profile.",
        ]
          .filter(Boolean)
          .join(" ");
      outcome = {
        progress: selected,
        winner: choice.winner,
        comparison: choice.comparison,
        repairs:
          choice.winner === "cloud"
            ? (remoteParsed?.repairs ?? [])
            : (localParsed?.repairs ?? []),
        updatedAt: shouldUpload
          ? new Date().toISOString()
          : timestampToIso(remoteEnvelope?.updated_at),
        uploaded: shouldUpload,
        publicProfilePublished: false,
        publicProfileEnabled: nextPublicProfileEnabled,
        notice,
      };
    },
    { userId, retryWriteLimitDenial: true },
  );

  if (outcome?.uploaded) recordLocalCloudWrite(userId);

  if (!outcome)
    throw new Error(
      "Your online progress could not be updated. Try again before playing.",
    );

  if (outcome.progress?.profile && servedCloudSaveData != null) {
    writeCloudSyncMark(
      userId,
      {
        saveHash: cloudSaveFingerprint(servedCloudSaveData),
        profileId: servedProfileId ?? outcome.progress.profile.id ?? null,
        usernameKey: publicProfileId(outcome.progress.profile.username),
      },
      storage,
    );
  }

  if (outcome.progress?.profile) {
    try {
      const publication = await publishPublicProfile(userId, outcome.progress);
      outcome.publicProfilePublished = publication.published;
      outcome.publicProfileEnabled = publication.enabled;
      outcome.profileIdentity = publication.profileIdentity ?? null;
      if (publication.conflict) {
        const collision = `Your progress is safe, but “${outcome.progress.profile.username}” is already reserved by another Cloud account. Choose a different name before sharing it.`;
        outcome.notice = [outcome.notice, collision].filter(Boolean).join(" ");
      }
    } catch (error) {
      outcome.publicProfilePublished = false;
      const missingRules =
        error?.code === "permission-denied" ||
        error?.code === "firestore/permission-denied";
      const publicationNotice = missingRules
        ? "Your progress is backed up, but your public profile is unavailable right now."
        : "Your progress is backed up, but your public profile could not be updated. Try again later.";
      outcome.notice = [outcome.notice, publicationNotice]
        .filter(Boolean)
        .join(" ");
    }
  }
  return outcome;
}

export async function deleteCloudSave(
  userId,
  progress = null,
  { deleteAccount = false } = {},
) {
  if (!userId)
    return {
      exists: false,
      envelope: null,
      settings: null,
      writeLimit: null,
      publicProfileWriteLimit: null,
      accountDeleted: deleteAccount,
    };
  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  const publicWriteLimitReference = publicProfileWriteLimitRef(
    database,
    userId,
  );
  let deletedEnvelope = null;
  let deletedSettings = null;
  let deletedWriteLimit = null;
  let deletedPublicWriteLimit = null;
  let deletedPublicProfiles = [];
  let nameClaimIdToRelease = null;
  try {
    const settingsSnapshot = await getDoc(settingsReference);
    const usernameKey = settingsSnapshot.exists()
      ? settingsSnapshot.data()?.username_key
      : null;
    if (typeof usernameKey === "string") {
      try {
        const nameSnapshot = await getDoc(
          profileNameRef(database, usernameKey),
        );
        if (nameSnapshot.exists() && nameSnapshot.data()?.owner_uid === userId)
          nameClaimIdToRelease = usernameKey;
      } catch {}
    }
  } catch {}

  const runDeleteTransaction = () =>
    runCloudTransaction(database, async (transaction) => {
      deletedEnvelope = null;
      deletedSettings = null;
      deletedWriteLimit = null;
      deletedPublicWriteLimit = null;
      deletedPublicProfiles = [];
      const [
        saveSnapshot,
        settingsSnapshot,
        writeLimitSnapshot,
        publicWriteLimitSnapshot,
      ] = await Promise.all([
        transaction.get(saveReference),
        transaction.get(settingsReference),
        transaction.get(writeLimitReference),
        transaction.get(publicWriteLimitReference),
      ]);
      const envelope = saveSnapshot.exists() ? saveSnapshot.data() : null;
      const settings = settingsSnapshot.exists()
        ? settingsSnapshot.data()
        : null;
      deletedEnvelope = envelope;
      deletedSettings = settings;
      deletedWriteLimit = writeLimitSnapshot.exists()
        ? writeLimitSnapshot.data()
        : null;
      deletedPublicWriteLimit = publicWriteLimitSnapshot.exists()
        ? publicWriteLimitSnapshot.data()
        : null;
      const publicIds = new Set();
      const addPublicId = (username) => {
        const id = publicProfileId(username);
        if (id) publicIds.add(id);
      };
      addPublicId(envelope?.public_profile_id);
      addPublicId(settings?.username_key);
      addPublicId(progress?.profile?.username);
      let savedProgress = null;
      if (envelope?.save_data) {
        try {
          const raw = decodeCloudSave(envelope.save_data);
          savedProgress = parseAndRepairProgress(JSON.stringify(raw)).progress;

          if (
            !Object.prototype.hasOwnProperty.call(
              envelope,
              "public_profile_enabled",
            ) &&
            !envelope.public_profile_id
          )
            addPublicId(savedProgress.profile?.username);
        } catch {
          throw publicProfileCleanupError();
        }
      }
      const publicIdsList = [...publicIds];
      const publicReferences = publicIdsList.map((id) =>
        doc(database, PUBLIC_PROFILE_COLLECTION, id),
      );
      const ownerReferences = publicIdsList.map((id) =>
        doc(database, PUBLIC_PROFILE_OWNER_COLLECTION, id),
      );
      const [publicSnapshots, ownerSnapshots] = await Promise.all([
        Promise.all(
          publicReferences.map((reference) => transaction.get(reference)),
        ),
        Promise.all(
          ownerReferences.map((reference) => transaction.get(reference)),
        ),
      ]);
      const ownershipAt = (index) => {
        const publicSnapshot = publicSnapshots[index];
        const ownerSnapshot = ownerSnapshots[index];
        const profileId = publicIdsList[index];
        const mapOwner = ownerSnapshot?.exists()
          ? ownerSnapshot.data()?.owner_uid
          : null;
        const mapOwned =
          mapOwner === userId && ownerSnapshot.data()?.profile_id === profileId;
        const linkedToThisSave =
          envelope?.public_profile_enabled === true &&
          envelope.public_profile_id === profileId;
        const ownsAlias = publicAliasOwnedByUser({
          userId,
          profileSnapshot: publicSnapshot,
          ownerSnapshot,
          profileId,
          linkedToThisSave,
        });
        return {
          publicOwned: ownsAlias,
          ownerOwned: Boolean(ownerSnapshot?.exists() && mapOwned),
        };
      };
      deletedPublicProfiles = publicSnapshots.flatMap((snapshot, index) =>
        ownershipAt(index).publicOwned && snapshot.exists()
          ? [{ id: publicReferences[index].id, data: snapshot.data() }]
          : [],
      );
      transaction.delete(saveReference);
      if (
        settings?.username_key &&
        settings.username_key === nameClaimIdToRelease
      )
        transaction.delete(profileNameRef(database, settings.username_key));
      if (deleteAccount) {
        if (settingsSnapshot.exists()) transaction.delete(settingsReference);
        if (writeLimitSnapshot.exists())
          transaction.delete(writeLimitReference);
        if (publicWriteLimitSnapshot.exists())
          transaction.delete(publicWriteLimitReference);
      }
      publicSnapshots.forEach((snapshot, index) => {
        const ownership = ownershipAt(index);
        if (ownership.publicOwned && snapshot.exists())
          transaction.delete(publicReferences[index]);
        if (ownership.ownerOwned) transaction.delete(ownerReferences[index]);
      });
    });

  await runDeleteTransaction();

  clearCloudSyncMark(userId);
  const envelopeForRecovery = deletedEnvelope;
  return {
    exists: Boolean(
      deletedEnvelope ||
      deletedSettings ||
      deletedWriteLimit ||
      deletedPublicWriteLimit ||
      deletedPublicProfiles.length,
    ),
    envelope: envelopeForRecovery,
    settings: deletedSettings,
    nameClaim: deletedSettings?.username_key
      ? {
          id: deletedSettings.username_key,
          data: {
            owner_uid: userId,
            profile_id: deletedSettings.profile_id,
          },
        }
      : null,
    writeLimit: deletedWriteLimit,
    publicProfileWriteLimit: deletedPublicWriteLimit,
    accountDeleted: deleteAccount,
    publicProfiles: deletedPublicProfiles,
  };
}

export async function restoreCloudSaveSnapshot(userId, snapshot) {
  const envelope = snapshot?.envelope;
  if (!userId || !envelope?.save_data) return { restored: false };

  let progress;
  try {
    const raw = decodeCloudSave(envelope.save_data);
    progress = parseAndRepairProgress(JSON.stringify(raw)).progress;
    if (!progress.profile) return { restored: false };
  } catch {
    return { restored: false };
  }

  const database = requireFirestore();
  const saveReference = doc(database, CLOUD_SAVE_COLLECTION, userId);
  const settingsReference = profileSettingsRef(database, userId);
  const writeLimitReference = saveWriteLimitRef(database, userId);
  const savedSettings = snapshot.settings ?? null;
  const nameClaim = snapshot.nameClaim ?? null;
  const profileWasPublic = envelope.public_profile_enabled === true;
  const waitMs = snapshot.accountDeleted
    ? 0
    : cappedCloudWriteWaitMs(snapshot.writeLimit);
  if (waitMs > 0)
    await new Promise((resolve) => setTimeout(resolve, waitMs + 50));

  let restored = false;
  let conflict = false;
  let privateFallback = false;
  const restore = async (restoreIdentity) => {
    await runCloudTransaction(
      database,
      async (transaction, attempt) => {
        const [currentSave, currentSettings, currentWriteLimit] =
          await Promise.all([
            transaction.get(saveReference),
            transaction.get(settingsReference),
            transaction.get(writeLimitReference),
          ]);
        if (currentSave.exists()) {
          conflict = true;
          return;
        }
        const writeWait = cappedCloudWriteWaitMs(
          currentWriteLimit.exists() ? currentWriteLimit.data() : null,
          { attempt },
        );
        if (writeWait > 0)
          throw new Error(
            "Wait a couple of seconds before restoring Cloud progress.",
          );

        const identityToRestore = currentSettings.exists()
          ? currentSettings.data()
          : savedSettings;
        if (restoreIdentity && identityToRestore) {
          const settings = currentSettings.exists()
            ? identityToRestore
            : {
                ...identityToRestore,
                username_changed_at: identityToRestore.username_key
                  ? serverTimestamp()
                  : null,
                avatar_changed_at: identityToRestore.avatar
                  ? serverTimestamp()
                  : null,
                updated_at: serverTimestamp(),
              };
          if (!currentSettings.exists())
            transaction.set(settingsReference, settings);
          if (nameClaim?.id && settings.username_key === nameClaim.id)
            transaction.set(
              profileNameRef(database, nameClaim.id),
              nameClaim.data,
            );
        } else if (!restoreIdentity && currentSettings.exists()) {
          const current = currentSettings.data();
          if (typeof current.username_key === "string")
            transaction.set(settingsReference, {
              ...current,
              username_key: null,
              updated_at: serverTimestamp(),
            });
        } else if (!currentSettings.exists()) {
          const previousSettings = identityToRestore ?? {};
          const previousName =
            typeof previousSettings.username_key === "string"
              ? previousSettings.username_key
              : null;
          const avatar = validAvatar(previousSettings.avatar)
            ? previousSettings.avatar
            : validAvatar(progress.profile.avatar)
              ? progress.profile.avatar
              : null;
          transaction.set(settingsReference, {
            ...cloudProfileSettingsDocument({
              usernameKey: null,
              profileId: progress.profile.id,
              avatar,
              nameChangedAt: previousName ? serverTimestamp() : null,
              avatarChangedAt: avatar ? serverTimestamp() : null,
            }),
            updated_at: serverTimestamp(),
          });
        }
        transaction.set(saveReference, {
          save_data: envelope.save_data,
          updated_at: serverTimestamp(),

          public_profile_id: null,
          public_profile_enabled:
            restoreIdentity &&
            profileWasPublic &&
            typeof identityToRestore?.username_key === "string",
        });
        transaction.set(writeLimitReference, cloudSaveWriteLimitDocument());
        restored = true;
      },
      { userId, retryWriteLimitDenial: true },
    );
  };

  try {
    await restore(true);
  } catch (error) {
    if (
      error?.code !== "permission-denied" &&
      error?.code !== "firestore/permission-denied"
    )
      throw error;

    privateFallback = true;
    restored = false;
    conflict = false;
    await restore(false);
  }

  if (!restored) return { restored: false, conflict };
  recordLocalCloudWrite(userId);
  if (!privateFallback && profileWasPublic)
    try {
      await publishPublicProfile(userId, progress, { enable: true });
    } catch {}
  return { restored: true, conflict, private: privateFallback };
}
