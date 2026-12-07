import { BASE_COOLDOWN_MS, rollSettings } from "./shop-data.js";

export const ROLL_ARBITER_TOLERANCE_MS = 1_500;
export const ROLL_ARBITER_MAX_FUTURE_SKEW_MS = 120_000;
export const CLOUD_ROLL_LOCK_KEY = "rngdle-cloud-roll-lock-v1";
const CLOUD_ROLL_CHANNEL = "rngdle-cloud-roll-lock";

const validTimestamp = (value) =>
  Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000;

function primaryRollId(entry) {
  const id = typeof entry?.id === "string" ? entry.id : "";
  if (!id) return "";
  const colon = id.indexOf(":");
  return colon > 0 ? id.slice(0, colon) : id;
}

function isInstantFollowupRoll(entry) {
  const fired = Array.isArray(entry?.fired) ? entry.fired : [];
  return fired.some(
    (item) =>
      item === "flywheel" || item?.id === "flywheel" || item?.freeRoll === true,
  );
}

export function extractOnlineRollActions(history = []) {
  if (!Array.isArray(history) || history.length === 0) return [];
  const byAction = new Map();
  for (const entry of history) {
    if (!entry || entry.type !== "roll") continue;
    if (entry.source === "offline") continue;
    if (!validTimestamp(entry.at)) continue;
    const actionId = primaryRollId(entry);
    if (!actionId) continue;
    const existing = byAction.get(actionId);
    if (!existing) {
      byAction.set(actionId, {
        id: actionId,
        at: entry.at,
        instant: isInstantFollowupRoll(entry),
      });
    } else {
      if (entry.at < existing.at) existing.at = entry.at;
      if (isInstantFollowupRoll(entry)) existing.instant = true;
    }
  }
  return [...byAction.values()].sort((a, b) =>
    a.at !== b.at ? a.at - b.at : a.id.localeCompare(b.id),
  );
}

export function conservativeCooldownWindowMs(local, cloud) {
  const localCd = rollSettings(local?.owned ?? []).cooldownMS;
  const cloudCd = rollSettings(cloud?.owned ?? []).cooldownMS;
  const minOwned = Math.min(
    Number.isFinite(localCd) && localCd > 0 ? localCd : BASE_COOLDOWN_MS,
    Number.isFinite(cloudCd) && cloudCd > 0 ? cloudCd : BASE_COOLDOWN_MS,
  );
  return Math.max(0, minOwned);
}

function sameLineageProfile(local, cloud) {
  const localId = local?.profile?.id;
  const cloudId = cloud?.profile?.id;
  return (
    typeof localId === "string" && localId.length > 0 && localId === cloudId
  );
}

export function clampSkewedRollLock(unlockAt, now, fullCooldownMs) {
  if (!validTimestamp(unlockAt)) return 0;
  const maxSafe = now + Math.max(fullCooldownMs, BASE_COOLDOWN_MS);
  return Math.min(unlockAt, maxSafe);
}

export function arbitrateConcurrentCloudRolls(
  local,
  cloud,
  { now = Date.now() } = {},
) {
  if (!sameLineageProfile(local, cloud)) {
    return { conflicted: false };
  }
  const localActions = extractOnlineRollActions(local?.history);
  const cloudActions = extractOnlineRollActions(cloud?.history);
  if (localActions.length === 0 || cloudActions.length === 0) {
    return { conflicted: false };
  }

  const localIds = new Set(localActions.map((item) => item.id));
  const cloudIds = new Set(cloudActions.map((item) => item.id));

  let commonAnchorAt = 0;
  let sharedCount = 0;
  for (const item of localActions) {
    if (cloudIds.has(item.id)) {
      sharedCount += 1;
      if (item.at > commonAnchorAt) commonAnchorAt = item.at;
    }
  }

  const localOnly = localActions.filter((item) => !cloudIds.has(item.id));
  const cloudOnly = cloudActions.filter((item) => !localIds.has(item.id));
  if (localOnly.length === 0 || cloudOnly.length === 0) {
    return { conflicted: false };
  }

  const fullCooldownMs = conservativeCooldownWindowMs(local, cloud);
  const thresholdMs = Math.max(0, fullCooldownMs - ROLL_ARBITER_TOLERANCE_MS);
  if (thresholdMs <= 0) {
    return { conflicted: false };
  }

  const firstLocal = localOnly[0];
  const firstCloud = cloudOnly[0];

  if (firstLocal.instant || firstCloud.instant) {
    return { conflicted: false };
  }

  const referenceNow = validTimestamp(now)
    ? now
    : Math.max(firstLocal.at, firstCloud.at);
  const maxAllowedAt = referenceNow + ROLL_ARBITER_MAX_FUTURE_SKEW_MS;

  const localSkewBack = sharedCount > 0 && firstLocal.at < commonAnchorAt;
  const cloudSkewBack = sharedCount > 0 && firstCloud.at < commonAnchorAt;
  const localSkewAhead = firstLocal.at > maxAllowedAt;
  const cloudSkewAhead = firstCloud.at > maxAllowedAt;

  if (localSkewBack && !cloudSkewBack) {
    const gapFromAnchor = Math.abs(firstCloud.at - commonAnchorAt);
    if (gapFromAnchor < fullCooldownMs * 2) {
      return {
        conflicted: true,
        winner: "cloud",
        reason: "concurrent-roll-cooldown",
        winningRoll: firstCloud,
        rejectedRoll: firstLocal,
        rejectedCount: localOnly.length,
        cooldownMs: fullCooldownMs,
        nextAllowedAt: clampSkewedRollLock(
          firstCloud.at + fullCooldownMs,
          referenceNow,
          fullCooldownMs,
        ),
        clockSkewDetected: "local-behind",
      };
    }
  }
  if (cloudSkewBack && !localSkewBack) {
    const gapFromAnchor = Math.abs(firstLocal.at - commonAnchorAt);
    if (gapFromAnchor < fullCooldownMs * 2) {
      return {
        conflicted: true,
        winner: "local",
        reason: "concurrent-roll-cooldown",
        winningRoll: firstLocal,
        rejectedRoll: firstCloud,
        rejectedCount: cloudOnly.length,
        cooldownMs: fullCooldownMs,
        nextAllowedAt: clampSkewedRollLock(
          firstLocal.at + fullCooldownMs,
          referenceNow,
          fullCooldownMs,
        ),
        clockSkewDetected: "cloud-behind",
      };
    }
  }

  if (localSkewAhead && !cloudSkewAhead) {
    return {
      conflicted: true,
      winner: "cloud",
      reason: "concurrent-roll-cooldown",
      winningRoll: firstCloud,
      rejectedRoll: firstLocal,
      rejectedCount: localOnly.length,
      cooldownMs: fullCooldownMs,
      nextAllowedAt: clampSkewedRollLock(
        firstCloud.at + fullCooldownMs,
        referenceNow,
        fullCooldownMs,
      ),
      clockSkewDetected: "local-ahead",
    };
  }
  if (cloudSkewAhead && !localSkewAhead) {
    return {
      conflicted: true,
      winner: "local",
      reason: "concurrent-roll-cooldown",
      winningRoll: firstLocal,
      rejectedRoll: firstCloud,
      rejectedCount: cloudOnly.length,
      cooldownMs: fullCooldownMs,
      nextAllowedAt: clampSkewedRollLock(
        firstLocal.at + fullCooldownMs,
        referenceNow,
        fullCooldownMs,
      ),
      clockSkewDetected: "cloud-ahead",
    };
  }

  const gapMs = Math.abs(firstLocal.at - firstCloud.at);
  if (gapMs >= thresholdMs) {
    return { conflicted: false };
  }

  let winner;
  if (firstLocal.at < firstCloud.at) winner = "local";
  else if (firstCloud.at < firstLocal.at) winner = "cloud";
  else
    winner = firstLocal.id.localeCompare(firstCloud.id) < 0 ? "local" : "cloud";

  const winningRoll = winner === "local" ? firstLocal : firstCloud;
  const rejectedRoll = winner === "local" ? firstCloud : firstLocal;
  const rejectedCount =
    winner === "local" ? cloudOnly.length : localOnly.length;

  return {
    conflicted: true,
    winner,
    reason: "concurrent-roll-cooldown",
    winningRoll,
    rejectedRoll,
    rejectedCount,
    gapMs,
    cooldownMs: fullCooldownMs,
    nextAllowedAt: clampSkewedRollLock(
      winningRoll.at + fullCooldownMs,
      referenceNow,
      fullCooldownMs,
    ),
    clockSkewDetected: null,
  };
}

export function enforceWinningRollCooldown(
  save,
  arbitration,
  now = Date.now(),
) {
  if (!save || !arbitration?.conflicted) return save;
  const floor = clampSkewedRollLock(
    arbitration.nextAllowedAt,
    now,
    arbitration.cooldownMs ?? BASE_COOLDOWN_MS,
  );
  if (!floor || floor <= now) return save;
  const current = validTimestamp(save.cooldownUntil) ? save.cooldownUntil : 0;
  if (current >= floor) return save;
  return {
    ...save,
    cooldownUntil: floor,
  };
}

function getStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readCloudRollLease(userId, { storage, now = Date.now() } = {}) {
  if (!userId || typeof userId !== "string") return null;
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(CLOUD_ROLL_LOCK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const entry = parsed?.[userId];
    if (!entry || typeof entry !== "object") return null;
    if (!validTimestamp(entry.at) || !validTimestamp(entry.until)) return null;
    if (entry.until <= now) return null;
    return {
      rollId: typeof entry.rollId === "string" ? entry.rollId : "",
      at: entry.at,
      until: entry.until,
    };
  } catch {
    return null;
  }
}

export function claimCloudRollLease(
  userId,
  { rollId, at, cooldownMs, storage, now = Date.now() } = {},
) {
  if (!userId || typeof userId !== "string")
    return { allowed: true, lease: null };
  if (!validTimestamp(at)) return { allowed: true, lease: null };
  const safeCooldown = Math.max(
    0,
    Number.isFinite(cooldownMs) ? cooldownMs : 0,
  );
  if (safeCooldown <= 0) return { allowed: true, lease: null };
  const store = getStorage(storage);
  if (!store) return { allowed: true, lease: null };

  const existing = readCloudRollLease(userId, { storage: store, now });
  if (existing && existing.rollId !== rollId) {
    const earliestWins =
      existing.at <= at && at < existing.until - ROLL_ARBITER_TOLERANCE_MS;
    if (earliestWins) {
      return { allowed: false, lease: existing };
    }
  }

  const until = clampSkewedRollLock(at + safeCooldown, now, safeCooldown);
  const nextLease = {
    rollId: typeof rollId === "string" ? rollId : "",
    at,
    until,
  };
  try {
    const raw = store.getItem(CLOUD_ROLL_LOCK_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const table =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    table[userId] = nextLease;
    store.setItem(CLOUD_ROLL_LOCK_KEY, JSON.stringify(table));
    if (typeof globalThis.BroadcastChannel === "function") {
      const channel = new globalThis.BroadcastChannel(CLOUD_ROLL_CHANNEL);
      channel.postMessage({ userId, lease: nextLease });
      channel.close();
    }
  } catch {
    return { allowed: true, lease: nextLease };
  }
  return { allowed: true, lease: nextLease };
}

export function syncCloudRollLeaseFromSave(
  userId,
  save,
  { storage, now = Date.now() } = {},
) {
  if (!userId || !save) return;
  const actions = extractOnlineRollActions(save.history);
  const latest = actions.at(-1);
  const fullCooldownMs = rollSettings(save.owned ?? []).cooldownMS;
  const declaredUntil = validTimestamp(save.cooldownUntil)
    ? save.cooldownUntil
    : 0;
  const computedUntil = latest ? latest.at + fullCooldownMs : 0;
  const until = clampSkewedRollLock(
    Math.max(declaredUntil, computedUntil),
    now,
    fullCooldownMs,
  );
  if (until <= now || !latest) return;
  const store = getStorage(storage);
  if (!store) return;
  try {
    const existing = readCloudRollLease(userId, { storage: store, now });
    if (existing && existing.at < latest.at && existing.until > latest.at)
      return;
    const raw = store.getItem(CLOUD_ROLL_LOCK_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const table =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    table[userId] = { rollId: latest.id, at: latest.at, until };
    store.setItem(CLOUD_ROLL_LOCK_KEY, JSON.stringify(table));
  } catch {}
}

export function subscribeCloudRollLease(userId, onLease) {
  if (!userId || typeof onLease !== "function") return () => {};
  const cleanups = [];
  if (typeof globalThis.addEventListener === "function") {
    const onStorage = (event) => {
      if (event.key !== CLOUD_ROLL_LOCK_KEY) return;
      const lease = readCloudRollLease(userId);
      if (lease) onLease(lease);
    };
    globalThis.addEventListener("storage", onStorage);
    cleanups.push(() => globalThis.removeEventListener("storage", onStorage));
  }
  if (typeof globalThis.BroadcastChannel === "function") {
    try {
      const channel = new globalThis.BroadcastChannel(CLOUD_ROLL_CHANNEL);
      channel.onmessage = (event) => {
        const data = event?.data;
        if (data?.userId === userId && validTimestamp(data?.lease?.until)) {
          onLease(data.lease);
        }
      };
      cleanups.push(() => channel.close());
    } catch {}
  }
  return () => {
    for (const stop of cleanups) stop();
  };
}
