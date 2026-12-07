import { test, expect } from "@playwright/test";
import {
  CHESTS,
  CHEST_REWARD_TABLES,
  CHEST_REWARD_TIERS,
  CHEST_SLOT_COUNT,
  SHOP_AURA_POOLS,
  bankedChestCount,
  buildChestSlots,
  chestExpectedValue,
  chestTierRewards,
  tierAtLeast,
} from "../src/chests.js";
import { auraProducts } from "../src/shop-data.js";
import {
  BATTLE_PASS_MAX_XP,
  BATTLE_PASS_OVERFLOW_CHEST_BPEP,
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

test("all five compact chests maintain balanced expected value below 100%", () => {
  expect(CHESTS.map((c) => c.id)).toEqual([
    "chest-common",
    "chest-rare",
    "chest-epic",
    "chest-mythic",
    "chest-godly",
  ]);
  for (const chest of CHESTS) {
    const ev = chestExpectedValue(chest);
    expect(ev.expectedRatio).toBeGreaterThanOrEqual(0.52);
    expect(ev.expectedRatio).toBeLessThanOrEqual(0.68);
    expect(ev.directEpRatio).toBeLessThanOrEqual(0.56);
  }
  for (const tier of CHEST_REWARD_TIERS) {
    const weightSum = CHEST_REWARD_TABLES[tier].reduce(
      (sum, entry) => sum + entry.weight,
      0,
    );
    expect(weightSum).toBeCloseTo(100, 6);
  }
  const regularShopAuraIds = auraProducts
    .filter((item) => !item.eventOnly && item.family !== "chests")
    .map((item) => item.id)
    .sort();
  const pooledShopAuraIds = Object.values(SHOP_AURA_POOLS).flat().sort();
  expect(pooledShopAuraIds).toEqual(regularShopAuraIds);
});

test("chest slot rewards grant regular shop auras, task skip tokens, and bonus banked chests cleanly", () => {
  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    balance: 2_000_000,
    totalEarned: 2_000_000,
    tasks: {
      daily: { period: "", counts: {}, claimed: [], swaps: [], bonus: false },
      weekly: { period: "", counts: {}, claimed: [], swaps: [], bonus: false },
      skip: { tokens: 3, bought: [] },
    },
  };
  const slots = [
    {
      index: 0,
      number: 529148,
      tier: "rare",
      reward: {
        kind: "shop-aura",
        auraId: "starfall",
        name: "Starfall",
        duplicateEP: 36_000,
      },
      revealed: false,
      granted: null,
    },
    {
      index: 1,
      number: 530001,
      tier: "rare",
      reward: {
        kind: "shop-aura",
        auraId: "starfall",
        name: "Starfall",
        duplicateEP: 36_000,
      },
      revealed: false,
      granted: null,
    },
    {
      index: 2,
      number: 664925,
      tier: "epic",
      reward: { kind: "skip", count: 1, duplicateEP: 65_000 },
      revealed: false,
      granted: null,
    },
    {
      index: 3,
      number: 664926,
      tier: "epic",
      reward: { kind: "skip", count: 1, duplicateEP: 65_000 },
      revealed: false,
      granted: null,
    },
    {
      index: 4,
      number: 664927,
      tier: "epic",
      reward: {
        kind: "chest",
        chestId: "chest-common",
        name: "Common Chest",
        count: 1,
      },
      revealed: false,
      granted: null,
    },
    {
      index: 5,
      number: 530002,
      tier: "rare",
      reward: { kind: "ep", ep: 32_000, variant: "cache" },
      revealed: false,
      granted: null,
    },
  ];
  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:variety-1",
    chestId: "chest-rare",
    at,
    slots,
  });
  for (let i = 0; i < 6; i += 1) {
    state = applyProgress(state, {
      type: "chest-reveal-slot",
      index: i,
      at: at + i + 1,
    });
  }
  expect(state.owned).toContain("starfall");
  expect(state.pendingChest.slots[0].granted).toMatchObject({
    kind: "shop-aura",
    auraId: "starfall",
  });
  expect(state.pendingChest.slots[1].granted).toMatchObject({
    kind: "ep",
    ep: 36_000,
    duplicateOf: "Starfall",
  });
  expect(state.tasks.skip.tokens).toBe(4);
  expect(state.pendingChest.slots[2].granted).toMatchObject({
    kind: "skip",
    count: 1,
  });
  expect(state.pendingChest.slots[3].granted).toMatchObject({
    kind: "ep",
    ep: 65_000,
    duplicateOf: "Task Skip",
  });
  expect(bankedChestCount(state.chests, "chest-common")).toBe(1);
  expect(state.pendingChest.slots[4].granted).toMatchObject({
    kind: "chest",
    chestId: "chest-common",
    count: 1,
  });
  expect(state.pendingChest.slots[5].granted).toMatchObject({
    kind: "ep",
    ep: 32_000,
    variant: "cache",
  });
  const roundtrip = parseAndRepairProgress(JSON.stringify(state));
  expect(roundtrip.repairs).toEqual([]);
});

test("chest lifecycle is atomic, idempotent, reload-safe, and excludes badges/cycleEarnedEP", () => {
  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    balance: 1_000_000,
    totalEarned: 1_000_000,
  };
  const rolls = [
    { number: 529148, tier: "rare" },
    { number: 664925, tier: "epic" },
    { number: 718364, tier: "anomaly" },
    { number: 852719, tier: "mythic" },
    { number: 993399, tier: "godly" },
    { number: 530001, tier: "rare" },
  ];
  expect(rolls.every((row) => tierAtLeast(row.tier, "rare"))).toBe(true);
  const slots = buildChestSlots("chest-rare", rolls, {
    owned: [],
    pets: [],
    passActive: true,
  });

  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:spec-1",
    chestId: "chest-rare",
    at,
    slots,
  });
  expect(state.balance).toBe(520_000);
  expect(state.pendingChest?.slots).toHaveLength(CHEST_SLOT_COUNT);
  expect(() =>
    applyProgress(state, { type: "chest-complete", at: at + 1 }),
  ).toThrow(/six slots/i);

  for (let i = 0; i < CHEST_SLOT_COUNT; i += 1) {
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
  expect(state.chests.spent).toBe(480_000);
  expect(state.discovered).toEqual([]);
  expect(state.cycleEarnedEP).toBe(0);

  const tally = tallyEntries(state.history);
  expect(tally.rolls).toBe(0);
  expect(tally.spent).toBe(480_000);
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

  await expect(page.locator("#shop-chests .chest-card")).toHaveCount(5);
  await page
    .locator('[data-chest-id="chest-common"] .chest-buy-button')
    .click();

  await expect(page.locator(".chest-stage")).toBeVisible();
  await expect(page.locator("header.header")).toHaveCount(0);
  await expect(page.locator("footer")).toHaveCount(0);
  await expect(page.locator(".chest-slot")).toHaveCount(6);

  for (let i = 0; i < 6; i += 1) {
    await page.locator(`[data-slot-index="${i}"]`).click();
  }
  await expect(page.locator(".chest-collect-button")).toBeVisible();
  await page.locator(".chest-collect-button").click();
  await expect(page.locator("header.header")).toBeVisible();
});

test("chestTierRewards sums to 100% per tier and chest BPEP overflow banks Common Chests cleanly", () => {
  for (const tier of CHEST_REWARD_TIERS) {
    const entries = chestTierRewards(tier);
    expect(entries.length).toBeGreaterThan(0);
    const total = entries.reduce((sum, entry) => sum + entry.probability, 0);
    expect(total).toBeCloseTo(1, 6);
  }
  const at = Date.UTC(2027, 0, 10, 12);
  const bpepReward = chestTierRewards("rare").find(
    (entry) => entry.kind === "bpep",
  );
  expect(bpepReward).toBeTruthy();
  const bpepAmount = bpepReward.min;
  const slots = Array.from({ length: CHEST_SLOT_COUNT }, (_, i) => ({
    number: 500_000 + i,
    tier: "rare",
    reward: { kind: "bpep", bpep: bpepAmount },
  }));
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
    slots,
  });
  state = applyProgress(state, {
    type: "chest-reveal-slot",
    index: 0,
    at,
  });
  expect(Number.isNaN(state.balance)).toBe(false);
  expect(bankedChestCount(state.chests, "chest-common")).toBe(1);
  expect(state.pendingChest.slots[0].granted).toMatchObject({
    kind: "bpep",
    bpep: bpepAmount,
    overflowChests: 1,
  });
  const parsed = parseAndRepairProgress(JSON.stringify(state));
  expect(parsed.repairs).toEqual([]);
  expect(bankedChestCount(parsed.progress.chests, "chest-common")).toBe(1);
});
