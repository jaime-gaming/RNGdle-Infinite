export const OFFLINE_INTERVAL = 600000;
const OFFLINE_CAP = 144;

const OFFLINE_INTERVALS = [600000, 450000, 300000, 180000];
export const OFFLINE_CAPS = [144, 216, 288, 360];
const OFFLINE_CAP_BY_PRODUCT = {
  "offline-vault-1": 216,
  "offline-vault-2": 288,
  "offline-vault-3": 360,
};
export const PRESENCE_PREFIX = "rng-infinite-presence-v1:";
export const PRESENCE_STALE_MS = 45000;
export const PRESENCE_LOCK_PREFIX = "rng-infinite-open-tab-v1:";

export function presenceLockName(profileId, tabId, startedAt) {
  return `${PRESENCE_LOCK_PREFIX}${profileId}:${String(startedAt).padStart(16, "0")}:${tabId}`;
}

export async function otherOpenTab(
  profileId,
  tabId,
  startedAt,
  locks = globalThis.navigator?.locks,
) {
  if (!locks?.query)
    throw new Error(
      "This browser can't safely check open game tabs. Offline rewards are preserved; update it or try another browser.",
    );
  try {
    const { held = [] } = await locks.query();
    const prefix = `${PRESENCE_LOCK_PREFIX}${profileId}:`;
    const mine = presenceLockName(profileId, tabId, startedAt);
    return held.some(({ name }) => name?.startsWith(prefix) && name < mine);
  } catch {
    throw new Error(
      "Open game tabs could not be checked. Offline rewards are preserved; try again.",
    );
  }
}
export const OFFLINE_BATCH_MAX = 360;
const amount = (n) => Number.isSafeInteger(n) && n >= 0;
const timestamp = (n) => amount(n) && n <= 8640000000000000;
export function parseOffline(value, owned) {
  if (!owned.includes("offline-roller") || value == null) return null;

  const cap = owned.reduce(
    (largest, id) =>
      OFFLINE_CAP_BY_PRODUCT[id] > largest
        ? OFFLINE_CAP_BY_PRODUCT[id]
        : largest,
    OFFLINE_CAP,
  );
  if (!timestamp(value.lastSeenAt))
    throw new Error("Invalid offline timestamp");
  let batch = null,
    report = null;
  if (value.batch) {
    const b = value.batch;
    const intervalMS = b.intervalMS ?? OFFLINE_INTERVAL;
    if (
      typeof b.id !== "string" ||
      !b.id ||
      b.id.length > 100 ||
      !timestamp(b.since) ||
      !Array.isArray(b.numbers) ||
      !b.numbers.length ||
      b.numbers.length > cap ||
      !OFFLINE_INTERVALS.includes(intervalMS) ||
      !timestamp(b.since + b.numbers.length * intervalMS) ||
      b.numbers.some((n) => !amount(n) || n > 1000000) ||
      !amount(b.index) ||
      b.index >= b.numbers.length ||
      !amount(b.ep) ||
      !amount(b.newBadges)
    )
      throw new Error("Invalid offline commitment");
    batch = {
      id: b.id,
      since: b.since,
      ...(b.intervalMS != null ? { intervalMS } : {}),
      numbers: b.numbers,
      index: b.index,
      ep: b.ep,
      newBadges: b.newBadges,
    };
  }
  if (value.report) {
    const r = value.report;
    if (
      typeof r.id !== "string" ||
      r.id.length > 100 ||
      !amount(r.rolls) ||
      !amount(r.ep) ||
      !amount(r.newBadges) ||
      !timestamp(r.at)
    )
      throw new Error("Invalid offline report");
    report = {
      id: r.id,
      rolls: r.rolls,
      ep: r.ep,
      newBadges: r.newBadges,
      at: r.at,
    };
  }
  return { lastSeenAt: value.lastSeenAt, batch, report };
}

export function matchesOfflineCommitment(offline, action) {
  const batch = offline?.batch;
  if (!batch || action.source !== "offline") return false;
  const index = batch.index,
    interval = batch.intervalMS ?? OFFLINE_INTERVAL;
  return (
    amount(index) &&
    index < batch.numbers.length &&
    action.id === `${batch.id}:${index}` &&
    action.result?.number === batch.numbers[index] &&
    action.at === batch.since + (index + 1) * interval
  );
}

export function offlinePlan(
  offline,
  now,
  presences,
  tabId,
  visible,
  intervalMS = OFFLINE_INTERVAL,
  cap = OFFLINE_CAP,
) {
  if (!OFFLINE_INTERVALS.includes(intervalMS))
    throw new Error("Invalid offline interval");
  if (!OFFLINE_CAPS.includes(cap)) throw new Error("Invalid offline cap");
  const arrivedAt = presences.find((p) => p.id === tabId)?.at ?? now;
  const others = presences.filter((p) => p.id !== tabId && p.at <= arrivedAt);
  const since = Math.max(
    offline?.lastSeenAt ?? now,
    ...others.map((p) => p.at),
  );
  const online = others.some(
    (p) => p.visible && now - p.at < PRESENCE_STALE_MS,
  );
  return {
    since,
    count:
      visible && !online
        ? Math.min(cap, Math.max(0, Math.floor((now - since) / intervalMS)))
        : 0,
  };
}
export function readPresence(profileId) {
  const prefix = PRESENCE_PREFIX + profileId + ":",
    rows = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const p = JSON.parse(localStorage.getItem(key));
      if (amount(p.at))
        rows.push({
          id: key.slice(prefix.length),
          at: p.at,
          visible: p.visible === true,
        });
    } catch {}
  }
  return rows;
}
export function writePresence(profileId, tabId, at, visible) {
  const prefix = PRESENCE_PREFIX + profileId + ":";
  for (const p of readPresence(profileId))
    if (p.id !== tabId && at - p.at > PRESENCE_STALE_MS)
      localStorage.removeItem(prefix + p.id);
  localStorage.setItem(prefix + tabId, JSON.stringify({ at, visible }));
}
export function markPresenceHidden(profileId, tabId, at = Date.now()) {
  if (!profileId || !tabId) return;
  try {
    writePresence(profileId, tabId, at, false);
  } catch {}
}
export function removePresence(profileId, tabId) {
  if (!profileId || !tabId) return;
  try {
    localStorage.removeItem(PRESENCE_PREFIX + profileId + ":" + tabId);
  } catch {}
}
export function clearPresence(profileId) {
  for (const p of readPresence(profileId))
    localStorage.removeItem(PRESENCE_PREFIX + profileId + ":" + p.id);
}
