import { test, expect } from "@playwright/test";
import {
  CHESTS,
  CHEST_SLOT_COUNT,
  buildChestSlots,
  chestExpectedValue,
  tierAtLeast,
} from "../src/chests.js";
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
    expect(ev.expectedRatio).toBeGreaterThan(0.75);
    expect(ev.expectedRatio).toBeLessThan(0.95);
    expect(ev.directEpRatio).toBeLessThan(0.85);
  }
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
  expect(state.balance).toBe(625_000);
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
  expect(state.chests.spent).toBe(375_000);
  expect(state.discovered).toEqual([]);
  expect(state.cycleEarnedEP).toBe(0);

  const tally = tallyEntries(state.history);
  expect(tally.rolls).toBe(0);
  expect(tally.spent).toBe(375_000);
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
