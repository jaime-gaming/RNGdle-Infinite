import { randomBytes, randomUUID } from "node:crypto";
import { expect, test } from "./helpers/clock.js";
import { waitForApp } from "./helpers/app.js";
import {
  accountSwitchSnapshot,
  cacheLocalSaveForUser,
  readCachedSaveForUser,
  chooseSaveWinner,
  clearCloudDirty,
  cloudAccountOwnsLocalSave,
  cloudProfileIdentity,
  cappedCloudWriteWaitMs,
  cloudSaveWriteWaitMs,
  cloudConflictCloudChanged,
  cloudConflictVersionChanged,
  cloudSaveFingerprint,
  cloudSyncTrust,
  compareSaveEpoch,
  compareSaveRichness,
  saveProgressScore,
  decodeCloudSave,
  encodeCloudSave,
  isCloudDirty,
  isPublicAliasOwnedByUser,
  markCloudDirty,
  mayUseLocalSaveForCloudUser,
  readCloudDirtyOwner,
  readCloudSyncMark,
  restoredSaveOwner,
  saveHasProgress,
  selectLocalSaveForCloudUser,
  summarizeSaveProgress,
  writeCloudSyncMark,
  clearCloudSyncMark,
} from "../src/cloud-save.js";
import { UNKNOWN_CLOUD_OWNER } from "../src/save-owner.js";
import { SAVE_VAULT_TAG, unpackVaultSave } from "../src/save-codec.js";
import {
  AVATAR_LIMIT,
  applyProgress,
  emptyProgress,
  HISTORY_LIMIT,
} from "../src/progress.js";

function memoryStorage() {
  const data = new Map();
  return {
    get length() {
      return data.size;
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    getItem(key) {
      return data.get(String(key)) ?? null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    removeItem(key) {
      data.delete(String(key));
    },
  };
}

test("per-account device recovery caches use compact encoding and still open", () => {
  const storage = memoryStorage();
  const save = {
    ...emptyProgress(),
    profile: { id: "cached-profile", username: "CachedPlayer", createdAt: 1 },
    balance: 42,
  };
  expect(
    cacheLocalSaveForUser("cached-user", JSON.stringify(save), storage),
  ).toBe(true);
  expect(
    storage
      .getItem("rng-infinite-cloud-cache-v1:uid:cached-user")
      .startsWith(SAVE_VAULT_TAG),
  ).toBe(true);
  expect(
    JSON.parse(unpackVaultSave(readCachedSaveForUser("cached-user", storage))),
  ).toEqual(save);
});

test("Cloud write cooldown waits two seconds from the trusted timestamp", () => {
  expect(
    cloudSaveWriteWaitMs({ last_write_at: new Date(10_000) }, 11_250),
  ).toBe(750);
  expect(
    cloudSaveWriteWaitMs({ last_write_at: new Date(10_000) }, 12_000),
  ).toBe(0);
  expect(cloudSaveWriteWaitMs(null, 10_000)).toBe(0);
});

test("public alias cleanup never claims a document owned by another Cloud account", () => {
  expect(
    isPublicAliasOwnedByUser({
      userId: "user-a",
      profileId: "alice",
      linkedToThisSave: true,
      owner: { owner_uid: "user-b", profile_id: "alice" },
    }),
  ).toBe(false);
  expect(
    isPublicAliasOwnedByUser({
      userId: "user-a",
      profileId: "alice",
      linkedToThisSave: true,
      profile: { owner_uid: "user-b" },
    }),
  ).toBe(false);
  expect(
    isPublicAliasOwnedByUser({
      userId: "user-a",
      profileId: "alice",
      linkedToThisSave: true,
      profile: { username: "alice" },
    }),
  ).toBe(true);
  expect(
    isPublicAliasOwnedByUser({
      userId: "user-a",
      profileId: "alice",
      linkedToThisSave: true,
      owner: { owner_uid: "user-a", profile_id: "alice" },
    }),
  ).toBe(true);
  expect(
    isPublicAliasOwnedByUser({
      userId: "user-a",
      profileId: "alice",
      linkedToThisSave: true,
      owner: { owner_uid: "user-a", profile_id: "other-alias" },
    }),
  ).toBe(false);
  expect(
    isPublicAliasOwnedByUser({
      userId: "user-a",
      profileId: "alice",
      linkedToThisSave: true,
    }),
  ).toBe(false);
});

test("Cloud profile identities expose reservation and server cooldown dates", () => {
  const settings = {
    username_key: "alice",
    username_changed_at: "2026-10-01T12:00:00.000Z",
    avatar_changed_at: "2026-10-25T12:00:00.000Z",
  };
  expect(cloudProfileIdentity(settings, "ALICE")).toMatchObject({
    reserved: true,
    usernameKey: "alice",
    nameChangeAvailableAt: "2026-10-31T12:00:00.000Z",
    avatarChangeAvailableAt: "2026-11-01T12:00:00.000Z",
  });
  expect(cloudProfileIdentity(settings, "different-name")).toMatchObject({
    reserved: false,
    usernameKey: "alice",
    nameChangeAvailableAt: "2026-10-31T12:00:00.000Z",
  });
});

const empty = { profile: null };
const localA = { profile: { id: "profile-a" } };
const localB = { profile: { id: "profile-b" } };
const progress = (overrides = {}) => ({
  ...emptyProgress(),
  profile: { id: "profile-a", username: "player-a", createdAt: 1 },
  ...overrides,
});

test("same-profile progress that wins by durable dimensions is automatic", () => {
  const cloud = progress({ balance: 100, totalEarned: 100 });
  const richerLocal = progress({ balance: 150, totalEarned: 150 });

  expect(compareSaveRichness(richerLocal, cloud)).toBe("local");
  expect(chooseSaveWinner(richerLocal, cloud)).toMatchObject({
    winner: "local",
    richerCopy: true,
  });
});

test("equal progress keeps local preferences and mixed progress is scored", () => {
  const cloud = progress({ balance: 100, totalEarned: 200 });
  const tie = progress({
    profile: { id: "profile-a", username: "another-name", createdAt: 1 },
    balance: 100,
    totalEarned: 200,
  });
  const incomparable = progress({ balance: 150, totalEarned: 150 });
  const anotherProfile = progress({
    profile: { id: "profile-b", username: "player-b", createdAt: 2 },
    balance: 1000,
    totalEarned: 1000,
  });

  expect(chooseSaveWinner(tie, cloud)).toMatchObject({
    winner: "local",
    preferencesOnly: true,
  });
  expect(compareSaveRichness(incomparable, cloud)).toBe("incomparable");
  expect(saveProgressScore(incomparable)).toBe(saveProgressScore(cloud));
  expect(chooseSaveWinner(incomparable, cloud)).toMatchObject({
    winner: "cloud",
    progressScoreTie: true,
    comparison: "progress-score-tie",
  });
  expect(compareSaveRichness(anotherProfile, cloud)).toBe("incomparable");
  expect(chooseSaveWinner(anotherProfile, cloud)).toMatchObject({
    winner: "choice",
    choiceReason: "profile",
  });
  expect(
    chooseSaveWinner(anotherProfile, cloud, { decision: "local" }),
  ).toMatchObject({ winner: "local", selectedByUser: true });
  expect(
    chooseSaveWinner(anotherProfile, cloud, { decision: "cloud" }),
  ).toMatchObject({ winner: "cloud", selectedByUser: true });
});

test("mixed progress across devices keeps the copy that holds more things", () => {
  const cloud = progress({
    balance: 900,
    totalEarned: 4_000,
    owned: ["eclipse", "prism"],
    discovered: ["A", "B", "C"],
    pets: ["cat"],
  });
  const local = progress({
    balance: 100,
    totalEarned: 3_000,
    owned: ["eclipse"],
    discovered: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"],
    pets: ["cat", "fox"],
    skills: ["lucky-charm"],
  });

  expect(compareSaveRichness(local, cloud)).toBe("incomparable");
  expect(saveProgressScore(local)).toBeGreaterThan(saveProgressScore(cloud));
  expect(chooseSaveWinner(local, cloud)).toMatchObject({
    winner: "local",
    richerCopy: true,
  });
  expect(chooseSaveWinner(cloud, local)).toMatchObject({
    winner: "cloud",
    richerCopy: true,
  });
  expect(compareSaveRichness(local, local)).toBe("equal");
  expect(saveProgressScore({ profile: null })).toBe(0);
});

test("an explicit save choice still takes priority over automatic arbitration", () => {
  const cloud = progress({ balance: 100, totalEarned: 200 });
  const incomparable = progress({ balance: 150, totalEarned: 150 });

  expect(
    chooseSaveWinner(incomparable, cloud, { decision: "local" }),
  ).toMatchObject({
    winner: "local",
    selectedByUser: true,
  });
  expect(
    chooseSaveWinner(incomparable, cloud, { decision: "cloud" }),
  ).toMatchObject({
    winner: "cloud",
    selectedByUser: true,
  });
});

test("a conflict choice is rejected when either compared save has changed", () => {
  const expected = {
    expectedCloudExists: true,
    expectedCloudSaveData: "cloud-v1",
    expectedLocalSource: "local-v1",
  };

  expect(
    cloudConflictVersionChanged({
      ...expected,
      cloudExists: true,
      cloudSaveData: "cloud-v1",
      localSource: "local-v1",
    }),
  ).toBe(false);
  expect(
    cloudConflictVersionChanged({
      ...expected,
      cloudExists: true,
      cloudSaveData: "cloud-v1",
      localSource: "local-v2",
    }),
  ).toBe(true);
  expect(
    cloudConflictVersionChanged({
      ...expected,
      cloudExists: true,
      cloudSaveData: "cloud-v2",
      localSource: "local-v1",
    }),
  ).toBe(true);
  expect(
    cloudConflictVersionChanged({
      ...expected,
      cloudExists: false,
      cloudSaveData: null,
      localSource: "local-v1",
    }),
  ).toBe(true);
});

test("settings and log volume do not count as game progress", () => {
  const cloud = progress();
  const local = progress({
    profile: { ...cloud.profile, avatar: "avatar-mark" },
    cooldownUntil: 600_000,
    receiptFloor: 500_000,
    history: Array.from({ length: 40 }, (_, index) => ({
      id: `note-${index}`,
      type: "note",
      at: index + 1,
    })),
    events: { rngween: { at: 10 } },
    bookmarks: ["roll-1"],
    loadouts: [{ id: "saved-rack", skills: [] }],
  });

  expect(compareSaveRichness(local, cloud)).toBe("equal");

  expect(chooseSaveWinner(local, cloud)).toMatchObject({
    winner: "local",
    preferencesOnly: true,
  });
});

test("the comparison summary reports durable progress rather than save size", () => {
  const saved = progress({
    balance: 500,
    totalEarned: 12_000,
    cycleEarnedEP: 2_500,
    rebirths: 4,
    ultraRebirths: 1,
    rollbacks: 2,
    freshStarts: 1,
    surplusBanked: 5,
    owned: ["quickwind-1", "clockwork-1"],
    skills: ["lucky-charm"],
    pets: ["cat"],
    history: [{ id: "roll-a", type: "roll", ep: 8_000, at: 2 }],
  });
  expect(summarizeSaveProgress(saved)).toMatchObject({
    balance: 500,
    totalEarned: 12_000,
    cycleEarnedEP: 2_500,
    rebirths: 4,
    prestiges: 1,
    rollbacks: 2,
    freshStarts: 1,
    surplusBanked: 5,
    rolls: 1,
    bestRollEP: 8_000,
    upgrades: 2,
    skills: 1,
    companions: 1,
  });
});

test("Cloud conflict summaries show cosmetics and lifetime Pass progress", () => {
  const saved = progress({
    owned: ["quickwind-1", "pass-snowglobe", "pass-carillon"],
    battlePass: {
      ...emptyProgress().battlePass,
      seasonId: "first-light-1",
      xp: 18_000,
      premium: true,
      claimed: ["free-1"],
      archive: [{ seasonId: "first-light-0", xp: 8_000, claimed: 2 }],
    },
  });

  expect(summarizeSaveProgress(saved)).toMatchObject({
    cosmetics: 2,
    battlePass: {
      xp: 18_000,
      premium: true,
      claimed: 3,
      archivedSeasons: 1,
    },
  });
});

test("same-profile copies automatically keep the later reset generation", () => {
  const olderCloud = progress({
    balance: 9_000_000,
    totalEarned: 9_000_000,
    rebirths: 6,
    ultraRebirths: 3,
    freshStarts: 0,
  });
  const newerLocal = progress({
    balance: 0,
    totalEarned: 0,
    rebirths: 0,
    ultraRebirths: 0,
    freshStarts: 1,
  });

  expect(compareSaveEpoch(newerLocal, olderCloud)).toBe("local");
  expect(chooseSaveWinner(newerLocal, olderCloud)).toMatchObject({
    winner: "local",
    resetProgress: true,
    comparison: "reset-progress",
  });
  expect(
    chooseSaveWinner(newerLocal, olderCloud, { decision: "local" }),
  ).toMatchObject({ winner: "local", selectedByUser: true });
  expect(
    chooseSaveWinner(newerLocal, olderCloud, { decision: "cloud" }),
  ).toMatchObject({ winner: "cloud", selectedByUser: true });
});

test("rebirth progress is compared inside a later prestige generation", () => {
  const prestigeOnly = progress({ ultraRebirths: 1, rebirths: 0 });
  const rebirthAndPrestige = progress({ ultraRebirths: 1, rebirths: 4 });

  expect(compareSaveEpoch(rebirthAndPrestige, prestigeOnly)).toBe("local");
  expect(chooseSaveWinner(rebirthAndPrestige, prestigeOnly)).toMatchObject({
    winner: "local",
    resetProgress: true,
    comparison: "reset-progress",
  });
});

test("a later rollback generation wins automatically", () => {
  const earlier = progress({ rollbacks: 0, ultraRebirths: 3, rebirths: 6 });
  const laterRollback = progress({
    rollbacks: 1,
    ultraRebirths: 0,
    rebirths: 0,
  });
  expect(compareSaveEpoch(laterRollback, earlier)).toBe("local");
  expect(chooseSaveWinner(laterRollback, earlier)).toMatchObject({
    winner: "local",
    resetProgress: true,
    comparison: "reset-progress",
  });
});

test("a legacy fresh-start save still wins against its older cloud era", () => {
  const oldEra = progress({
    ultraRebirths: 3,
    rebirths: 6,
    balance: 50_000,
    totalEarned: 100_000,
    cycleEarnedEP: 30_000_000,
  });
  const freshStart = {
    ...progress({
      freshStarts: 1,
      balance: 0,
      totalEarned: 0,
      cycleEarnedEP: 0,
    }),
    history: [{ id: "fresh-start:1", type: "fresh-start", at: 500, count: 1 }],
  };

  expect(freshStart.freshStarts).toBe(1);
  expect(freshStart.balance).toBe(0);
  expect(compareSaveEpoch(freshStart, oldEra)).toBe("local");
  expect(compareSaveRichness(freshStart, oldEra)).toBe("incomparable");
  expect(chooseSaveWinner(freshStart, oldEra)).toMatchObject({
    winner: "local",
    resetProgress: true,
    comparison: "reset-progress",
  });
});

test("different profile IDs always require confirmation", () => {
  const shell = progress({ balance: 0, totalEarned: 0 });
  const playedHere = {
    ...progress({
      profile: { id: "profile-b", username: "player-b", createdAt: 2 },
      balance: 250,
      totalEarned: 400,
    }),
    history: [{ id: "roll-1", type: "roll", at: 3, number: 7, ep: 400 }],
  };

  expect(saveHasProgress(shell)).toBe(false);
  expect(saveHasProgress(playedHere)).toBe(true);
  expect(saveHasProgress(empty)).toBe(false);

  expect(chooseSaveWinner(playedHere, shell)).toMatchObject({
    winner: "choice",
    choiceReason: "profile",
  });
  expect(chooseSaveWinner(shell, playedHere)).toMatchObject({
    winner: "choice",
    choiceReason: "profile",
  });

  const sameProfileShell = {
    ...shell,
    profile: { ...playedHere.profile },
  };
  expect(chooseSaveWinner(playedHere, sameProfileShell)).toMatchObject({
    winner: "local",
    richerCopy: true,
  });
});

test("a settled roll is newer than the online copy that still holds it pending", () => {
  const pendingRoll = {
    id: "roll-pending",
    number: 1234,
    at: 10,
    startedAt: 10,
    rollMS: 2_000,
    cooldownMS: 1_000,
  };
  const settled = {
    ...progress({ balance: 400, totalEarned: 400 }),
    history: [
      { id: "roll-pending", type: "roll", at: 12, number: 1234, ep: 400 },
    ],
  };
  const cloudWithPending = progress({ pendingRoll });
  expect(saveHasProgress(cloudWithPending)).toBe(true);

  expect(compareSaveRichness(settled, cloudWithPending)).toBe("local");
  expect(chooseSaveWinner(settled, cloudWithPending)).toMatchObject({
    winner: "local",
  });

  const otherPending = progress({
    pendingRoll: { ...pendingRoll, id: "roll-other", number: 99 },
  });
  expect(compareSaveRichness(otherPending, cloudWithPending)).toBe(
    "incomparable",
  );
});

test("this device's own synced lineage continues without asking", () => {
  const cloud = progress({ balance: 9_000, totalEarned: 12_000, rebirths: 2 });
  const afterRebirth = progress({
    balance: 500,
    totalEarned: 12_500,
    cycleEarnedEP: 0,
    rebirths: 3,
  });
  const behind = progress({ balance: 100, totalEarned: 1_000, rebirths: 1 });

  expect(chooseSaveWinner(afterRebirth, cloud)).toMatchObject({
    winner: "local",
    resetProgress: true,
  });
  expect(
    chooseSaveWinner(afterRebirth, cloud, { trusted: true }),
  ).toMatchObject({ winner: "local", resetProgress: true, trusted: true });
  expect(chooseSaveWinner(behind, cloud, { trusted: true })).toMatchObject({
    winner: "cloud",
    resetProgress: true,
    trusted: true,
  });
});

test("an explicit restore wins over the online copy of the same profile", () => {
  const cloud = progress({ balance: 9_000, totalEarned: 9_000, rebirths: 2 });
  const restoredOlder = progress({
    balance: 100,
    totalEarned: 1_000,
    rebirths: 1,
  });

  expect(
    chooseSaveWinner(restoredOlder, cloud, { localAuthoritative: true }),
  ).toMatchObject({ winner: "local", authoritativeRestore: true });

  const otherProfile = progress({
    profile: { id: "profile-b", username: "player-b", createdAt: 2 },
    balance: 100,
  });
  expect(
    chooseSaveWinner(otherProfile, cloud, { localAuthoritative: true }),
  ).toMatchObject({ winner: "choice", choiceReason: "profile" });
});

test("a local change during the review keeps the choice, a remote change does not", () => {
  const expected = {
    expectedCloudExists: true,
    expectedCloudSaveData: "cloud-v1",
  };
  expect(
    cloudConflictCloudChanged({
      ...expected,
      cloudExists: true,
      cloudSaveData: "cloud-v1",
    }),
  ).toBe(false);
  expect(
    cloudConflictCloudChanged({
      ...expected,
      cloudExists: true,
      cloudSaveData: "cloud-v2",
    }),
  ).toBe(true);
  expect(
    cloudConflictCloudChanged({
      ...expected,
      cloudExists: false,
      cloudSaveData: null,
    }),
  ).toBe(true);
});

test("the sync mark remembers the exact online document, per account", () => {
  const storage = memoryStorage();
  const document = "packed-save-bytes";
  expect(cloudSaveFingerprint(document)).toBe(cloudSaveFingerprint(document));
  expect(cloudSaveFingerprint(document)).not.toBe(
    cloudSaveFingerprint(`${document}x`),
  );
  expect(readCloudSyncMark("user-a", storage)).toBe(null);
  expect(
    writeCloudSyncMark(
      "user-a",
      {
        saveHash: cloudSaveFingerprint(document),
        profileId: "profile-a",
        usernameKey: "player-a",
      },
      storage,
    ),
  ).toBe(true);
  expect(readCloudSyncMark("user-a", storage)).toMatchObject({
    saveHash: cloudSaveFingerprint(document),
    profileId: "profile-a",
    usernameKey: "player-a",
    authoritative: false,
  });
  expect(readCloudSyncMark("user-b", storage)).toBe(null);
  expect(clearCloudSyncMark("user-a", storage)).toBe(true);
  expect(readCloudSyncMark("user-a", storage)).toBe(null);
});

test("an unowned local save remains eligible only when the cloud account is empty", () => {
  const selected = selectLocalSaveForCloudUser({
    userId: "user-a",
    localOwner: null,
    localProgress: localA,
    cachedProgress: null,
    emptyProgress: empty,
  });
  expect(selected).toEqual({ progress: localA, owner: null });
  expect(mayUseLocalSaveForCloudUser("user-a", selected.owner, false)).toBe(
    true,
  );
  expect(mayUseLocalSaveForCloudUser("user-a", selected.owner, true)).toBe(
    false,
  );
  expect(mayUseLocalSaveForCloudUser("user-a", "user-a", true)).toBe(true);
  expect(mayUseLocalSaveForCloudUser("user-a", "user-b", false)).toBe(false);
  expect(
    mayUseLocalSaveForCloudUser("user-a", UNKNOWN_CLOUD_OWNER, false),
  ).toBe(false);
});

test("a recovery copy cannot cross account boundaries or import over an existing save", () => {
  expect(
    restoredSaveOwner({
      copyOwner: "user-a",
      userId: "user-b",
      authReady: true,
      cloudReady: true,
      cloudUserId: "user-b",
      cloudStatus: "synced",
    }).ok,
  ).toBe(false);
  expect(
    restoredSaveOwner({
      copyOwner: null,
      userId: "user-a",
      authReady: true,
      cloudReady: true,
      cloudUserId: "user-a",
      cloudStatus: "synced",
    }).ok,
  ).toBe(false);
  expect(
    restoredSaveOwner({
      copyOwner: null,
      userId: "user-a",
      authReady: true,
      cloudReady: true,
      cloudUserId: "user-a",
      cloudStatus: "empty",
    }),
  ).toMatchObject({ ok: true, ownerId: "user-a", imported: true });
  expect(
    restoredSaveOwner({
      copyOwner: "user-a",
      userId: "user-a",
      authReady: true,
      cloudReady: true,
      cloudUserId: "user-a",
      cloudStatus: "synced",
    }),
  ).toMatchObject({ ok: true, ownerId: "user-a" });
  expect(
    restoredSaveOwner({
      copyOwner: undefined,
      authReady: true,
      cloudReady: true,
    }),
  ).toMatchObject({ ok: true, ownerId: UNKNOWN_CLOUD_OWNER });
});

test("an account switch uses only that account's cache, never the previous save", () => {
  const selected = selectLocalSaveForCloudUser({
    userId: "user-b",
    localOwner: "user-a",
    localProgress: localA,
    cachedProgress: localB,
    emptyProgress: empty,
  });
  expect(selected).toEqual({ progress: localB, owner: "user-b" });

  const uncached = selectLocalSaveForCloudUser({
    userId: "user-b",
    localOwner: "user-a",
    localProgress: localA,
    cachedProgress: null,
    emptyProgress: empty,
  });
  expect(uncached).toEqual({ progress: empty, owner: null });
});

test("the same account keeps its local save available for dirty recovery", () => {
  expect(
    selectLocalSaveForCloudUser({
      userId: "user-a",
      localOwner: "user-a",
      localProgress: localA,
      cachedProgress: localB,
      emptyProgress: empty,
    }),
  ).toEqual({ progress: localA, owner: "user-a" });
});

test("account deletion only removes a local save owned by that account", () => {
  expect(cloudAccountOwnsLocalSave("user-a", "user-a")).toBe(true);
  expect(cloudAccountOwnsLocalSave("user-a", "user-b")).toBe(false);
  expect(cloudAccountOwnsLocalSave("user-a", "")).toBe(false);
  expect(cloudAccountOwnsLocalSave("", "user-a")).toBe(false);
});

test("switching accounts caches live progress after a failed local write", () => {
  const staleDiskSave = JSON.stringify(progress({ balance: 100 }));
  const liveProgress = progress({ balance: 200 });

  expect(
    accountSwitchSnapshot({
      localRaw: staleDiskSave,
      progress: liveProgress,
      localSaveHealthy: false,
    }),
  ).toBe(JSON.stringify(liveProgress));
  expect(
    accountSwitchSnapshot({
      localRaw: staleDiskSave,
      progress: liveProgress,
      localSaveHealthy: true,
    }),
  ).toBe(staleDiskSave);
});

test("dirty snapshots remain associated with each account while switching users", () => {
  const storage = memoryStorage();
  markCloudDirty("user-a", storage);
  markCloudDirty("user-b", storage);

  expect(readCloudDirtyOwner(storage)).toBe("user-b");
  expect(isCloudDirty("user-a", storage)).toBe(true);
  expect(isCloudDirty("user-b", storage)).toBe(true);

  clearCloudDirty("user-b", storage);
  expect(isCloudDirty("user-b", storage)).toBe(false);
  expect(isCloudDirty("user-a", storage)).toBe(true);
  clearCloudDirty("user-a", storage);
  expect(isCloudDirty("user-a", storage)).toBe(false);
});

test("a legacy single-owner dirty marker survives the first account switch", () => {
  const storage = memoryStorage();
  storage.setItem("rng-infinite-cloud-dirty-v1", "user-a");
  markCloudDirty("user-b", storage);

  expect(isCloudDirty("user-a", storage)).toBe(true);
  expect(isCloudDirty("user-b", storage)).toBe(true);
});

test("clearing all dirty markers also removes per-account recovery flags", () => {
  const storage = memoryStorage();
  markCloudDirty("user-a", storage);
  markCloudDirty("user-b", storage);
  clearCloudDirty(null, storage);

  expect(readCloudDirtyOwner(storage)).toBe("");
  expect(isCloudDirty("user-a", storage)).toBe(false);
  expect(isCloudDirty("user-b", storage)).toBe(false);
});

test("Firestore payloads use the vault compression and round-trip the whole save", () => {
  const save = {
    ...localA,
    history: [{ id: "old-aura", type: "rngween-aura", at: 123 }],
    rngweenLimited: { skinEarned: true },
  };
  const packed = encodeCloudSave(save);

  expect(packed.startsWith(SAVE_VAULT_TAG)).toBe(true);
  expect(decodeCloudSave(packed)).toEqual(save);
});

test("25,000 history entries and a maximum avatar fit within Firestore's 900 KB save budget", () => {
  const prefix = "data:image/png;base64,";
  const avatar = `${prefix}${randomBytes(180_000)
    .toString("base64")
    .slice(0, AVATAR_LIMIT - prefix.length)}`;
  const entropy = randomBytes(HISTORY_LIMIT * 32);
  let offset = 0;
  const random = () => {
    const value = entropy.readUInt32LE(offset);
    offset += 4;
    return value;
  };
  const tiers = [
    "trash",
    "common",
    "uncommon",
    "rare",
    "epic",
    "anomaly",
    "mythic",
    "godly",
  ];
  const badges = [
    "INFINITE_ROLL_7",
    "INFINITE_DIVISIBLE_BY_3",
    "INFINITE_PALINDROME",
    "INFINITE_ZERO",
  ];
  const save = {
    ...emptyProgress(),
    profile: {
      id: "size-profile",
      username: "SizedPlayer",
      createdAt: 1700000000000,
      avatar,
    },
    history: Array.from({ length: HISTORY_LIMIT }, (_, index) => ({
      id: randomUUID(),
      type: "roll",
      at: 1760000000000 + index * 1000,
      number: random() % 1000001,
      tier: tiers[random() % tiers.length],
      ep: random() % 100000,
      badges: badges.filter(() => random() % 4 === 0),
      ...(index % 5 === 0
        ? { walletBonus: 12500, walletMultiplier: 1.25 }
        : {}),
      ...(index % 10 === 0 ? { skills: ["spark", "overdrive"] } : {}),
      ...(index % 7 === 0 ? { draws: 3 } : {}),
    })),
  };
  const packed = encodeCloudSave(save);
  expect(new TextEncoder().encode(packed).byteLength).toBeLessThan(900_000);
  const restored = decodeCloudSave(packed);
  expect(restored.profile.avatar).toBe(avatar);
  expect(restored.history).toHaveLength(HISTORY_LIMIT);
  expect(restored).toEqual(save);
});

test("Cloud encoding refuses payloads above the Firestore rules limit before any write", () => {
  const oversized = {
    ...emptyProgress(),
    padding: randomBytes(1_000_000).toString("base64"),
  };
  expect(() => encodeCloudSave(oversized)).toThrow(/too large to back up/);
});

test("uncompressed legacy save documents remain readable", () => {
  expect(decodeCloudSave(JSON.stringify(localA))).toEqual(localA);
});

test("corrupt Firestore save strings fail closed", () => {
  expect(() => decodeCloudSave("rngvault1:not-valid-gzip")).toThrow(
    "could not be opened",
  );
});

test("sync trust needs this device's exact document and the same game profile", () => {
  const document = "packed-save-bytes";
  const mark = {
    saveHash: cloudSaveFingerprint(document),
    profileId: "profile-a",
    usernameKey: "player-a",
    authoritative: false,
  };
  expect(
    cloudSyncTrust({
      mark,
      cloudExists: true,
      cloudSaveData: document,
      cloudProfileId: "profile-a",
    }),
  ).toEqual({ trusted: true, localAuthoritative: false });

  expect(
    cloudSyncTrust({
      mark,
      cloudExists: true,
      cloudSaveData: `${document}-other`,
      cloudProfileId: "profile-a",
    }),
  ).toEqual({ trusted: false, localAuthoritative: false });

  expect(
    cloudSyncTrust({
      mark,
      cloudExists: true,
      cloudSaveData: document,
      cloudProfileId: "profile-b",
    }),
  ).toEqual({ trusted: false, localAuthoritative: false });
  expect(
    cloudSyncTrust({
      mark,
      cloudExists: false,
      cloudSaveData: null,
      cloudProfileId: "profile-a",
    }),
  ).toEqual({ trusted: false, localAuthoritative: false });
  expect(
    cloudSyncTrust({
      mark: { ...mark, authoritative: true },
      cloudExists: true,
      cloudSaveData: `${document}-older`,
      cloudProfileId: "profile-a",
    }),
  ).toEqual({ trusted: false, localAuthoritative: true });
});

test("cappedCloudWriteWaitMs clamps slow-clock server skew while keeping cloudSaveWriteWaitMs pure", () => {
  const now = 1_700_000_000_000;
  const oneHourAhead = { last_write_at: new Date(now + 3_600_000) };
  expect(cloudSaveWriteWaitMs(oneHourAhead, now)).toBe(3_602_000);
  expect(cloudSaveWriteWaitMs(oneHourAhead, now)).toBeGreaterThan(3_600_000);
  expect(cappedCloudWriteWaitMs(oneHourAhead, { now, attempt: 0 })).toBe(2_000);
  expect(cappedCloudWriteWaitMs(oneHourAhead, { now, attempt: 1 })).toBe(0);
  const recent = { last_write_at: new Date(now - 500) };
  expect(cappedCloudWriteWaitMs(recent, { now, attempt: 0 })).toBe(1_500);
  expect(cappedCloudWriteWaitMs(recent, { now, attempt: 1 })).toBe(1_500);
  const expired = { last_write_at: new Date(now - 3_000) };
  expect(cappedCloudWriteWaitMs(expired, { now, attempt: 0 })).toBe(0);
});
