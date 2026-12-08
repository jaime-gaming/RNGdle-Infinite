import { test, expect } from "@playwright/test";
import {
  CHESTS,
  CHEST_DIGIT_COUNT,
  CHEST_REWARD_TABLES,
  CHEST_REWARD_TIERS,
  SEASONAL_CHESTS,
  SEASONAL_REWARD_TABLES,
  SHOP_AURA_POOLS,
  addBankedChests,
  bankedChestCount,
  buildChestDraw,
  buildChestUpgrade,
  chestAuraOdds,
  chestDigitsToNumber,
  expectedChestValue,
  numberToChestDigits,
  rollChestDrop,
  rollChestDropTable,
  seasonalChestsForSeason,
  tierAtLeast,
} from "../src/chests.js";
import { auraProducts } from "../src/shop-data.js";
import {
  BATTLE_PASS_MAX_XP,
  BATTLE_PASS_OVERFLOW_CHEST_BPEP,
  BATTLE_PASS_OVERFLOW_CHEST_ID,
  emptyBattlePass,
} from "../src/battle-pass.js";
import { tallyEntries } from "../src/history-tally.js";
import {
  applyProgress,
  emptyProgress,
  parseAndRepairProgress,
} from "../src/progress.js";
import { seedProgress, testProfile } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

function revealAllSixDigits(state, at) {
  let next = state;
  for (let i = 0; i < CHEST_DIGIT_COUNT; i += 1) {
    if (i < CHEST_DIGIT_COUNT - 1) {
      expect(next.pendingChest.granted).toBeNull();
    }
    next = applyProgress(next, {
      type: "chest-reveal-slot",
      index: i,
      at: at + i + 1,
    });
  }
  return next;
}

test("all five shop chests and Season 3 pass chests maintain balanced weights, EV, and 26-aura parity", () => {
  expect(CHESTS.map((c) => c.id)).toEqual([
    "chest-common",
    "chest-rare",
    "chest-epic",
    "chest-mythic",
    "chest-godly",
  ]);
  for (const chest of CHESTS) {
    const ev = expectedChestValue(chest);
    expect(ev.ratio).toBeGreaterThanOrEqual(0.52);
    expect(ev.ratio).toBeLessThanOrEqual(0.66);
    expect(ev.directRatio).toBeLessThanOrEqual(0.56);
    expect(chest.shopAvailable).toBe(true);
  }
  for (const chest of SEASONAL_CHESTS) {
    expect(chest.seasonal).toBe(true);
    expect(chest.shopAvailable).toBe(false);
    expect(chest.price).toBe(0);
    const ev = expectedChestValue(chest);
    expect(ev.ratio).toBeGreaterThanOrEqual(0.5);
    expect(ev.ratio).toBeLessThanOrEqual(0.68);
  }
  for (const tableMap of [
    CHEST_REWARD_TABLES,
    SEASONAL_REWARD_TABLES["season-3"],
  ]) {
    for (const tier of CHEST_REWARD_TIERS) {
      const weightSum = tableMap[tier].reduce(
        (sum, entry) => sum + entry.weight,
        0,
      );
      expect(weightSum).toBeCloseTo(100, 6);
    }
  }
  const regularShopAuraIds = auraProducts
    .filter((item) => !item.eventOnly && item.family !== "vault")
    .map((item) => item.id)
    .sort();
  const pooledShopAuraIds = Object.values(SHOP_AURA_POOLS).flat().sort();
  expect(pooledShopAuraIds).toEqual(regularShopAuraIds);
});

test("numberToChestDigits maps 0..1,000,000 cleanly to 6 unique digit columns", () => {
  expect(numberToChestDigits(0)).toEqual([0, 0, 0, 0, 0, 0]);
  expect(numberToChestDigits(4219)).toEqual([0, 0, 4, 2, 1, 9]);
  expect(numberToChestDigits(529148)).toEqual([5, 2, 9, 1, 4, 8]);
  expect(numberToChestDigits(999999)).toEqual([9, 9, 9, 9, 9, 9]);
  expect(numberToChestDigits(1_000_000)).toEqual([10, 0, 0, 0, 0, 0]);
  for (const sample of [0, 7, 4219, 529148, 999999, 1_000_000]) {
    expect(chestDigitsToNumber(numberToChestDigits(sample))).toBe(sample);
  }
});

test("single-number chest grants reward only once all six digits are revealed and supports all reward kinds", () => {
  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    balance: 6_000_000,
    totalEarned: 6_000_000,
    tasks: {
      daily: { period: "", counts: {}, claimed: [], swaps: [], bonus: false },
      weekly: { period: "", counts: {}, claimed: [], swaps: [], bonus: false },
      skip: { tokens: 3, bought: [], lastUsed: {} },
    },
  };

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:shop-aura-1",
    chestId: "chest-rare",
    at,
    draw: {
      number: 529148,
      tier: "rare",
      reward: {
        kind: "shop-aura",
        poolTier: "rare",
        auraId: "starfall",
        duplicateEP: 110_000,
      },
    },
  });
  for (let i = 0; i < 5; i += 1) {
    state = applyProgress(state, {
      type: "chest-reveal-slot",
      index: i,
      at: at + i + 1,
    });
  }
  expect(state.owned).not.toContain("starfall");
  expect(state.pendingChest.granted).toBeNull();
  state = applyProgress(state, {
    type: "chest-reveal-slot",
    index: 5,
    at: at + 6,
  });
  expect(state.owned).toContain("starfall");
  expect(state.pendingChest.granted).toMatchObject({
    kind: "shop-aura",
    auraId: "starfall",
  });
  state = applyProgress(state, { type: "chest-complete", at: at + 10 });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:shop-aura-dup",
    chestId: "chest-rare",
    at: at + 20,
    draw: {
      number: 530001,
      tier: "rare",
      reward: {
        kind: "shop-aura",
        poolTier: "rare",
        auraId: "starfall",
        duplicateEP: 110_000,
      },
    },
  });
  state = revealAllSixDigits(state, at + 20);
  expect(state.pendingChest.granted).toMatchObject({
    kind: "ep",
    ep: 110_000,
    duplicateOf: "Starfall",
  });
  state = applyProgress(state, { type: "chest-complete", at: at + 30 });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:skip-1",
    chestId: "chest-epic",
    at: at + 40,
    draw: {
      number: 664925,
      tier: "epic",
      reward: { kind: "skip", count: 1, duplicateEP: 175_000 },
    },
  });
  state = revealAllSixDigits(state, at + 40);
  expect(state.tasks.skip.tokens).toBe(4);
  expect(state.pendingChest.granted).toMatchObject({ kind: "skip", count: 1 });
  state = applyProgress(state, { type: "chest-complete", at: at + 50 });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:skip-full",
    chestId: "chest-epic",
    at: at + 60,
    draw: {
      number: 664926,
      tier: "epic",
      reward: { kind: "skip", count: 1, duplicateEP: 175_000 },
    },
  });
  state = revealAllSixDigits(state, at + 60);
  expect(state.pendingChest.granted).toMatchObject({
    kind: "ep",
    ep: 175_000,
    duplicateOf: "Task Skip",
  });
  state = applyProgress(state, { type: "chest-complete", at: at + 70 });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:bonus-1",
    chestId: "chest-epic",
    at: at + 80,
    draw: {
      number: 664927,
      tier: "epic",
      reward: { kind: "chest", chestId: "chest-common", count: 1 },
    },
  });
  state = revealAllSixDigits(state, at + 80);
  expect(bankedChestCount(state.chests, "chest-common")).toBe(1);
  expect(state.pendingChest.granted).toMatchObject({
    kind: "chest",
    chestId: "chest-common",
    count: 1,
  });
  const roundtrip = parseAndRepairProgress(JSON.stringify(state));
  expect(roundtrip.repairs).toEqual([]);
});

test("seasonal pass chests are non-purchasable and can drop active season pass auras", () => {
  const s3Chests = seasonalChestsForSeason("season-3");
  expect(s3Chests.map((c) => c.id)).toEqual([
    "chest-s3-common",
    "chest-s3-rare",
    "chest-s3-epic",
  ]);
  for (const chest of s3Chests) {
    const odds = chestAuraOdds(chest);
    expect(odds.map((a) => a.id)).toEqual([
      "pass-zero-mark",
      "pass-silver-thread",
    ]);
    expect(odds.every((a) => a.probability > 0)).toBe(true);
  }

  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    balance: 5_000_000,
    totalEarned: 5_000_000,
    chests: addBankedChests(undefined, "chest-s3-epic", 2),
  };

  expect(() =>
    applyProgress(state, {
      type: "chest-buy",
      id: "chest:s3-cant-buy",
      chestId: "chest-s3-epic",
      at,
      draw: {
        number: 664925,
        tier: "epic",
        reward: {
          kind: "season-aura",
          seasonId: "season-3",
          auraId: "pass-silver-thread",
          duplicateEP: 480_000,
        },
      },
    }),
  ).toThrow(/cannot be bought/i);

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:s3-open-1",
    chestId: "chest-s3-epic",
    useBanked: true,
    at,
    draw: {
      number: 664925,
      tier: "epic",
      reward: {
        kind: "season-aura",
        seasonId: "season-3",
        auraId: "pass-silver-thread",
        duplicateEP: 480_000,
      },
    },
  });
  expect(state.balance).toBe(5_000_000);
  expect(bankedChestCount(state.chests, "chest-s3-epic")).toBe(1);
  state = revealAllSixDigits(state, at);
  expect(state.owned).toContain("pass-silver-thread");
  expect(state.pendingChest.granted).toMatchObject({
    kind: "season-aura",
    auraId: "pass-silver-thread",
  });
  state = applyProgress(state, { type: "chest-complete", at: at + 20 });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:s3-open-dup",
    chestId: "chest-s3-epic",
    useBanked: true,
    at: at + 30,
    draw: {
      number: 664926,
      tier: "epic",
      reward: {
        kind: "season-aura",
        seasonId: "season-3",
        auraId: "pass-silver-thread",
        duplicateEP: 480_000,
      },
    },
  });
  state = revealAllSixDigits(state, at + 30);
  expect(state.pendingChest.granted).toMatchObject({
    kind: "ep",
    ep: 480_000,
    duplicateOf: "Gilded Seam",
  });
  expect(state.balance).toBe(5_480_000);
  const rehydrated = parseAndRepairProgress(JSON.stringify(state));
  expect(rehydrated.repairs).toEqual([]);
});

test("chest lifecycle is atomic, idempotent, reload-safe, and excludes badges/cycleEarnedEP", () => {
  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    balance: 1_000_000,
    totalEarned: 1_000_000,
  };
  const roll = { number: 529148, tier: "rare" };
  expect(tierAtLeast(roll.tier, "rare")).toBe(true);
  const draw = buildChestDraw("chest-rare", roll, {
    owned: [],
    pets: [],
    passActive: true,
  });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:spec-1",
    chestId: "chest-rare",
    at,
    draw,
  });
  expect(state.balance).toBe(500_000);
  expect(state.pendingChest?.digits).toEqual([5, 2, 9, 1, 4, 8]);
  expect(() =>
    applyProgress(state, { type: "chest-complete", at: at + 1 }),
  ).toThrow(/six digits/i);

  for (let i = 0; i < CHEST_DIGIT_COUNT; i += 1) {
    state = applyProgress(state, {
      type: "chest-reveal-slot",
      index: i,
      at: at + i + 1,
    });
    expect(
      applyProgress(state, {
        type: "chest-reveal-slot",
        index: i,
        at: at + i + 1,
      }),
    ).toBe(state);
  }

  const rehydrated = parseAndRepairProgress(JSON.stringify(state));
  expect(rehydrated.repairs).toEqual([]);
  state = applyProgress(rehydrated.progress, {
    type: "chest-complete",
    at: at + 50,
  });
  expect(state.pendingChest).toBeNull();
  expect(state.chests.opened).toBe(1);
  expect(state.chests.spent).toBe(500_000);
  expect(state.discovered).toEqual([]);
  expect(state.cycleEarnedEP).toBe(0);

  const tally = tallyEntries(state.history);
  expect(tally.rolls).toBe(0);
  expect(tally.spent).toBe(500_000);
});

test("chest BPEP overflow banks the active season pass chest cleanly", () => {
  const at = Date.UTC(2027, 0, 10, 12);
  const bpepEntry = CHEST_REWARD_TABLES.rare.find(
    (entry) => entry.kind === "bpep",
  );
  expect(bpepEntry).toBeTruthy();
  const bpepAmount = bpepEntry.min;
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    balance: 500_000,
    totalEarned: 500_000,
    battlePass: {
      ...emptyBattlePass(),
      seasonId: "season-3",
      xp: BATTLE_PASS_MAX_XP,
      overflow: BATTLE_PASS_OVERFLOW_CHEST_BPEP - bpepAmount,
    },
  };
  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:overflow-1",
    chestId: "chest-rare",
    at,
    draw: {
      number: 500_000,
      tier: "rare",
      reward: { kind: "bpep", bpep: bpepAmount },
    },
  });
  state = revealAllSixDigits(state, at);
  expect(Number.isNaN(state.balance)).toBe(false);
  expect(bankedChestCount(state.chests, BATTLE_PASS_OVERFLOW_CHEST_ID)).toBe(1);
  expect(state.pendingChest.granted).toMatchObject({
    kind: "bpep",
    bpep: bpepAmount,
    overflowChests: 1,
    overflowChestId: "chest-s3-upgradable",
  });
  const parsed = parseAndRepairProgress(JSON.stringify(state));
  expect(parsed.repairs).toEqual([]);
  expect(
    bankedChestCount(parsed.progress.chests, BATTLE_PASS_OVERFLOW_CHEST_ID),
  ).toBe(1);

  const completed = applyProgress(parsed.progress, {
    type: "chest-complete",
    at: at + 50,
  });
  const upgradeStarted = applyProgress(completed, {
    type: "chest-upgrade-start",
    chestId: "chest-s3-upgradable",
    at: at + 100,
    upgrade: buildChestUpgrade("season-3", {
      source: "overflow",
      startedAt: at + 100,
    }),
  });
  expect(bankedChestCount(upgradeStarted.chests, "chest-s3-upgradable")).toBe(
    0,
  );
  expect(upgradeStarted.pendingChestUpgrade?.source).toBe("overflow");
});

test("online rolls can drop banked Shop and active-season chests while offline rolls never do", () => {
  const s3At = Date.UTC(2027, 0, 10, 12);
  const offSeasonAt = Date.UTC(2027, 1, 15, 12);
  const s3Table = rollChestDropTable({
    seasonId: "season-3",
    passActive: true,
  });
  const offTable = rollChestDropTable({
    seasonId: "season-3",
    passActive: false,
  });
  expect(s3Table.length).toBe(8);
  expect(offTable.length).toBe(5);
  expect(rollChestDrop(0, { seasonId: "season-3", passActive: true })).toBe(
    "chest-common",
  );
  expect(
    rollChestDrop(0.0046, { seasonId: "season-3", passActive: true }),
  ).toBe("chest-s3-common");
  expect(
    rollChestDrop(0.0046, { seasonId: "season-3", passActive: false }),
  ).toBe(null);
  expect(rollChestDrop(0.99, { seasonId: "season-3", passActive: true })).toBe(
    null,
  );

  const rollResult = {
    number: 477410,
    totalEP: 5000,
    tier: "uncommon",
    badges: [],
  };
  const online = applyProgress(emptyProgress(), {
    type: "complete",
    id: "drop-online-1",
    at: s3At,
    cooldownUntil: s3At + 1000,
    result: rollResult,
    chestDrop: "chest-s3-common",
  });
  expect(bankedChestCount(online.chests, "chest-s3-common")).toBe(1);
  expect(online.history.at(-1)).toMatchObject({
    id: "drop-online-1:chest",
    type: "chest-drop",
    chestId: "chest-s3-common",
  });
  expect(online.tasks.daily.counts).toMatchObject({
    uncommon: 1,
    even: 1,
    odd: 0,
    lucky7: 1,
    doubles: 1,
    round: 1,
    midpoint: 1,
  });
  const roundTrip = parseAndRepairProgress(JSON.stringify(online));
  expect(roundTrip.repairs).toEqual([]);
  expect(bankedChestCount(roundTrip.progress.chests, "chest-s3-common")).toBe(
    1,
  );

  const offline = applyProgress(emptyProgress(), {
    type: "complete",
    id: "drop-offline-1",
    source: "offline",
    at: s3At,
    cooldownUntil: s3At + 1000,
    result: rollResult,
    chestDrop: "chest-common",
  });
  expect(bankedChestCount(offline.chests, "chest-common")).toBe(0);
  expect(offline.history.some((entry) => entry.type === "chest-drop")).toBe(
    false,
  );

  const offSeason = applyProgress(emptyProgress(), {
    type: "complete",
    id: "drop-offseason-1",
    at: offSeasonAt,
    cooldownUntil: offSeasonAt + 1000,
    result: rollResult,
    chestDrop: "chest-s3-common",
  });
  expect(bankedChestCount(offSeason.chests, "chest-s3-common")).toBe(0);

  const draw = buildChestDraw(
    "chest-common",
    { number: 477410, tier: "uncommon" },
    { owned: [], pets: [] },
  );
  let opened = applyProgress(
    {
      ...emptyProgress(),
      profile: testProfile,
      balance: 200_000,
      totalEarned: 200_000,
    },
    {
      type: "chest-buy",
      id: "task-chest-1",
      chestId: "chest-common",
      at: s3At,
      draw,
    },
  );
  opened = revealAllSixDigits(opened, s3At);
  opened = applyProgress(opened, { type: "chest-complete", at: s3At + 50 });
  expect(opened.tasks.daily.counts.chests).toBe(1);
  expect(opened.tasks.weekly.counts.chests).toBe(1);
});

test("buying a chest in Shop -> Chests opens the dedicated full-screen vault without header or footer", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: testProfile,
    balance: 500_000,
    totalEarned: 500_000,
  });
  await page.goto("/shop/chests");
  await waitForApp(page);

  await expect(page.locator("#shop-chests .shop-card-chest")).toHaveCount(5);
  await page
    .locator('[data-chest-id="chest-common"] .chest-buy-button')
    .click();

  await expect(page.locator(".chest-opening")).toBeVisible();
  await expect(page.locator("header.header")).toHaveCount(0);
  await expect(page.locator("footer")).toHaveCount(0);
  await expect(page.locator(".chest-digit-col")).toHaveCount(6);

  for (let i = 0; i < 6; i += 1) {
    await page.getByTestId(`chest-digit-${i}`).click();
  }
  await expect(page.locator(".chest-rarity-pill")).toBeVisible();
  await expect(page.locator(".chest-reward-pop")).toHaveCount(0);
  await page.getByTestId("chest-vault").click();
  await expect(page.locator(".chest-collect-button")).toBeVisible();
  await expect(page.locator(".chest-reward-pop")).toBeVisible();
  await page.locator(".chest-collect-button").click();
  await expect(page.locator("header.header")).toBeVisible();
});
