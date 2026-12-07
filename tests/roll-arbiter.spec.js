import { test, expect } from "@playwright/test";
import {
  arbitrateConcurrentCloudRolls,
  claimCloudRollLease,
  enforceWinningRollCooldown,
  readCloudRollLease,
} from "../src/roll-arbiter.js";
import { chooseSaveWinner } from "../src/cloud-save.js";
import { emptyProgress } from "../src/progress.js";
import { BASE_COOLDOWN_MS } from "../src/shop-data.js";

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

function saveWithRolls(rolls, extra = {}) {
  const earned = rolls.reduce((sum, roll) => sum + (roll.ep ?? 0), 0);
  return {
    ...emptyProgress(),
    profile: {
      id: "profile-sync-1",
      username: "cloudroller",
      createdAt: 1_000,
    },
    balance: earned,
    totalEarned: earned,
    history: rolls.map((roll) => ({
      type: "roll",
      number: 123456,
      tier: "common",
      badges: [],
      ep: 5_000,
      ...roll,
    })),
    ...extra,
  };
}

test("earliest timestamp wins across two devices rolling inside the same cooldown, even if the later roll earned much more EP", () => {
  const t0 = 1_750_000_000_000;
  const shared = { id: "roll-shared", at: t0, ep: 10_000 };
  const deviceA = saveWithRolls([
    shared,
    { id: "roll-a", at: t0 + BASE_COOLDOWN_MS + 1_000, ep: 2_000 },
  ]);
  const deviceB = saveWithRolls([
    shared,
    {
      id: "roll-b",
      at: t0 + BASE_COOLDOWN_MS + 5_000,
      ep: 500_000,
      tier: "godly",
    },
  ]);

  const fromA = chooseSaveWinner(deviceA, deviceB, {
    now: t0 + BASE_COOLDOWN_MS + 6_000,
  });
  expect(fromA.winner).toBe("local");
  expect(fromA.comparison).toBe("concurrent-roll-cooldown");
  expect(fromA.progress.history.map((e) => e.id)).toEqual([
    "roll-shared",
    "roll-a",
  ]);

  const fromB = chooseSaveWinner(deviceB, deviceA, {
    now: t0 + BASE_COOLDOWN_MS + 6_000,
  });
  expect(fromB.winner).toBe("cloud");
  expect(fromB.comparison).toBe("concurrent-roll-cooldown");
  expect(fromB.progress.history.map((e) => e.id)).toEqual([
    "roll-shared",
    "roll-a",
  ]);

  const locked = enforceWinningRollCooldown(
    fromB.progress,
    fromB.rollArbitration,
    t0 + BASE_COOLDOWN_MS + 6_000,
  );
  expect(locked.cooldownUntil).toBe(
    t0 + BASE_COOLDOWN_MS + 1_000 + BASE_COOLDOWN_MS,
  );
});

test("sequential rolls separated by a full cooldown are never rejected as concurrent duplicates", () => {
  const t0 = 1_750_000_000_000;
  const shared = { id: "roll-shared", at: t0, ep: 10_000 };
  const early = saveWithRolls([
    shared,
    { id: "roll-a", at: t0 + 60_000, ep: 5_000 },
  ]);
  const later = saveWithRolls([
    shared,
    { id: "roll-b", at: t0 + 60_000 + BASE_COOLDOWN_MS + 2_000, ep: 80_000 },
  ]);

  expect(
    arbitrateConcurrentCloudRolls(early, later, { now: t0 + 300_000 })
      .conflicted,
  ).toBe(false);
});

test("offline rolls, multi-draw siblings, and flywheel instant rolls do not trigger false conflicts", () => {
  const t0 = 1_750_000_000_000;
  const offlineA = saveWithRolls([
    { id: "off-1", at: t0 + 1_000, source: "offline" },
  ]);
  const offlineB = saveWithRolls([
    { id: "off-2", at: t0 + 1_200, source: "offline" },
  ]);
  expect(
    arbitrateConcurrentCloudRolls(offlineA, offlineB, { now: t0 + 2_000 })
      .conflicted,
  ).toBe(false);

  const shared = { id: "roll-0", at: t0, ep: 5_000 };
  const flywheelA = saveWithRolls([
    shared,
    { id: "roll-1", at: t0 + 5_000, fired: ["flywheel"], ep: 5_000 },
  ]);
  const normalB = saveWithRolls([
    shared,
    { id: "roll-2", at: t0 + 7_000, ep: 5_000 },
  ]);
  expect(
    arbitrateConcurrentCloudRolls(flywheelA, normalB, { now: t0 + 10_000 })
      .conflicted,
  ).toBe(false);

  const multi = saveWithRolls([
    { id: "roll-m", at: t0 + 1_000, ep: 5_000 },
    { id: "roll-m:extra-1", at: t0 + 1_000, ep: 5_000 },
  ]);
  expect(
    arbitrateConcurrentCloudRolls(multi, multi, { now: t0 + 2_000 }).conflicted,
  ).toBe(false);
});

test("clock skew behind the shared anchor or far in the future cannot hijack the winning roll", () => {
  const t0 = 1_750_000_000_000;
  const shared = { id: "roll-shared", at: t0, ep: 10_000 };
  const skewedBack = saveWithRolls([
    shared,
    { id: "roll-back", at: t0 - 30_000, ep: 400_000 },
  ]);
  const honest = saveWithRolls([
    shared,
    { id: "roll-honest", at: t0 + BASE_COOLDOWN_MS, ep: 5_000 },
  ]);
  const backResult = arbitrateConcurrentCloudRolls(skewedBack, honest, {
    now: t0 + BASE_COOLDOWN_MS + 2_000,
  });
  expect(backResult.conflicted).toBe(true);
  expect(backResult.winner).toBe("cloud");
  expect(backResult.clockSkewDetected).toBe("local-behind");

  const futureSkew = saveWithRolls([
    shared,
    { id: "roll-future", at: t0 + 10_000_000, ep: 400_000 },
  ]);
  const futureResult = arbitrateConcurrentCloudRolls(futureSkew, honest, {
    now: t0 + BASE_COOLDOWN_MS + 2_000,
  });
  expect(futureResult.conflicted).toBe(true);
  expect(futureResult.winner).toBe("cloud");
  expect(futureResult.clockSkewDetected).toBe("local-ahead");
});

test("same-millisecond ties break deterministically and explicit manual choices stay respected", () => {
  const t0 = 1_750_000_000_000;
  const a = saveWithRolls([{ id: "roll-alpha", at: t0, ep: 1_000 }]);
  const b = saveWithRolls([{ id: "roll-zeta", at: t0, ep: 900_000 }]);

  expect(arbitrateConcurrentCloudRolls(a, b, { now: t0 + 500 }).winner).toBe(
    "local",
  );
  expect(arbitrateConcurrentCloudRolls(b, a, { now: t0 + 500 }).winner).toBe(
    "cloud",
  );

  const manual = chooseSaveWinner(b, a, { decision: "local", now: t0 + 500 });
  expect(manual.winner).toBe("local");
  expect(manual.selectedByUser).toBe(true);
});

test("same-browser multi-tab Cloud roll lease blocks overlapping second rolls until cooldown expires", () => {
  const storage = memoryStorage();
  const t0 = 1_750_000_000_000;
  const cd = 45_000;

  const first = claimCloudRollLease("uid-1", {
    rollId: "r-1",
    at: t0,
    cooldownMs: cd,
    storage,
    now: t0,
  });
  expect(first.allowed).toBe(true);
  expect(readCloudRollLease("uid-1", { storage, now: t0 + 1_000 })?.until).toBe(
    t0 + cd,
  );

  const overlap = claimCloudRollLease("uid-1", {
    rollId: "r-2",
    at: t0 + 4_000,
    cooldownMs: cd,
    storage,
    now: t0 + 4_000,
  });
  expect(overlap.allowed).toBe(false);
  expect(overlap.lease.rollId).toBe("r-1");

  const afterCooldown = claimCloudRollLease("uid-1", {
    rollId: "r-3",
    at: t0 + cd,
    cooldownMs: cd,
    storage,
    now: t0 + cd,
  });
  expect(afterCooldown.allowed).toBe(true);
  expect(
    readCloudRollLease("uid-1", { storage, now: t0 + cd + 100 })?.rollId,
  ).toBe("r-3");
});
