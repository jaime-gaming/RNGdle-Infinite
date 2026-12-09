import { test, expect } from "@playwright/test";
import {
  REWARD_CATEGORIES,
  SEASONAL_CHEST_UPGRADE_CHANCES,
  describeGrantedReward,
  expectedChestValue,
  seasonalUpgradeDistribution,
  tierDistributionForChest,
} from "../src/chests.js";
import { formatEP } from "../src/roll-data.js";
import { mockRandom, showRoll } from "./helpers/random-roll.js";
import { seedProgress } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

const testProfile = {
  id: "p-fu10",
  username: "VaultTester",
  createdAt: Date.UTC(2027, 0, 5),
  description: "",
};

test("Jackpot EP replaces EP Cache in user-facing labels while preserving cache variant compatibility, and Season 3 upgrade odds are buffed", () => {
  const cacheCategory = REWARD_CATEGORIES.find((cat) => cat.id === "cache");
  expect(cacheCategory?.label).toBe("Jackpot EP");

  const copy = describeGrantedReward(
    { kind: "ep", ep: 250_000, variant: "cache" },
    formatEP,
  );
  expect(copy.label).toBe("+250,000 EP");
  expect(copy.detail).toContain("Jackpot EP");

  expect(SEASONAL_CHEST_UPGRADE_CHANCES).toEqual({
    commonToRare: 0.24,
    rareToEpic: 0.22,
  });
  const dist = seasonalUpgradeDistribution();
  expect(1 - dist.common).toBeGreaterThan(0.65);
  expect(dist.epic).toBeGreaterThan(0.22);

  const upgEv = expectedChestValue("chest-s3-upgradable");
  expect(upgEv.ratio).toBeGreaterThanOrEqual(0.5);
  expect(upgEv.ratio).toBeLessThanOrEqual(0.68);

  const upgTierDist = tierDistributionForChest("chest-s3-upgradable");
  const sum = upgTierDist.reduce((acc, row) => acc + row.probability, 0);
  expect(sum).toBeCloseTo(1, 6);
});

test("Home Roll keeps manual Share button while History omits roll share buttons", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await seedProgress(page, {
    profile: testProfile,
    balance: 10_000,
    totalEarned: 10_000,
    history: [
      {
        type: "roll",
        id: "hist-roll-1",
        number: 604827,
        tier: "common",
        totalEP: 100,
        at: Date.now() - 60_000,
      },
    ],
  });
  await page.goto("/");
  await waitForApp(page);
  await showRoll(page, 1337);

  const shareBtn = page.getByRole("button", { name: "Share", exact: true });
  await expect(shareBtn).toBeVisible();
  await shareBtn.click();
  await expect(
    page.getByRole("button", { name: "Copied result + link!", exact: true }),
  ).toBeVisible();

  await page.goto("/history");
  await waitForApp(page);
  await expect(page.locator(".activity-share")).toHaveCount(0);
});

test("no horizontal scroll overflow across viewports from 320px to 1280px", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: { ...testProfile, username: "LongVaultKeeperName" },
    balance: 5_000_000,
    totalEarned: 25_000_000,
    cycleEarnedEP: 25_000_000,
    rebirths: 2,
  });

  const widths = [320, 375, 390, 761, 820, 915, 960, 1005, 1060, 1150, 1280];
  const routes = [
    "/",
    "/shop/chests",
    "/shop/chests/odds",
    "/pass",
    "/history",
  ];

  for (const route of routes) {
    await page.goto(route);
    await waitForApp(page);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 820 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(
        overflow,
        `expected zero horizontal overflow on ${route} at ${width}px`,
      ).toBeLessThanOrEqual(0);
    }
  }
});

test("Season 3 Upgradable Chest forge has no inner chest, shows idle-only Strike! without count, and locks keyhole above body", async ({
  page,
}) => {
  await page.clock.install();
  await seedProgress(page, {
    profile: testProfile,
    balance: 500_000,
    totalEarned: 500_000,
    chests: {
      opened: 0,
      spent: 0,
      byTier: {},
      banked: { "chest-s3-upgradable": 1 },
    },
  });

  await page.goto("/shop/chests");
  await waitForApp(page);
  await page.getByRole("button", { name: /Upgrade & open/i }).click();

  const upgrade = page.getByTestId("chest-upgrade");
  await expect(upgrade).toBeVisible();

  // Never render an inner mini ChestArt SVG inside the forge vault
  await expect(upgrade.locator("svg.chest-art")).toHaveCount(0);

  // Prompt is hidden initially before idle timeout
  await expect(upgrade.locator(".chest-click-prompt")).toHaveCount(0);

  // After inactivity, "Strike!" appears without remaining count "(4)"
  await page.clock.runFor(2300);
  const prompt = upgrade.locator(".chest-click-prompt");
  await expect(prompt).toBeVisible();
  await expect(prompt).toHaveText("Strike!");

  // Keyhole clasp sits in a higher stacking layer than chest body
  const zOrder = await upgrade.evaluate((el) => {
    const lid = el.querySelector(".chest-vault-lid");
    const body = el.querySelector(".chest-vault-body");
    return {
      lidZ: Number(getComputedStyle(lid).zIndex) || 0,
      bodyZ: Number(getComputedStyle(body).zIndex) || 0,
    };
  });
  expect(zOrder.lidZ).toBeGreaterThan(zOrder.bodyZ);

  // Tapping triggers strike impact and hides prompt until idle again
  await page.getByTestId("chest-upgrade-button").click();
  await expect(upgrade.locator(".chest-click-prompt")).toHaveCount(0);
  await expect(upgrade.locator(".chest-strike-impact")).toHaveCount(1);
});

test("higher-rarity chest rewards build suspense longer than lower-rarity rewards, and Odds & Rewards surfaces Season 3 chests and Jackpot EP", async ({
  page,
}) => {
  await page.clock.install();

  // 1) Common chest reward timing in live UI
  await mockRandom(page, [100]);
  await seedProgress(page, {
    profile: testProfile,
    balance: 10_000_000,
    totalEarned: 10_000_000,
    chests: {
      opened: 0,
      spent: 0,
      byTier: {},
      banked: { "chest-common": 1, "chest-godly": 1 },
    },
  });
  await page.goto("/shop/chests");
  await waitForApp(page);
  await page
    .locator('[data-chest-id="chest-common"]')
    .getByRole("button", { name: /Open free chest/i })
    .click();
  for (let i = 0; i < 6; i += 1) {
    await page.getByTestId(`chest-digit-${i}`).click();
  }
  await page.clock.runFor(900);
  await expect(page.getByTestId("chest-opening")).toHaveAttribute(
    "data-chest-phase",
    "primed",
  );
  await page.getByTestId("chest-vault").click();
  await page.clock.runFor(2400);
  await expect(page.getByTestId("chest-reward-card")).toBeVisible();
  await page.getByTestId("chest-collect-button").click();
  await waitForApp(page);

  // 2) Godly chest reward timing takes noticeably longer than 2400ms
  await page
    .locator('[data-chest-id="chest-godly"]')
    .getByRole("button", { name: /Open free chest/i })
    .click();
  for (let i = 0; i < 6; i += 1) {
    await page.getByTestId(`chest-digit-${i}`).click();
  }
  await page.clock.runFor(900);
  await expect(page.getByTestId("chest-opening")).toHaveAttribute(
    "data-chest-phase",
    "primed",
  );
  await page.getByTestId("chest-vault").click();
  await page.clock.runFor(2400);
  // Still building suspense at 2.4s!
  await expect(page.getByTestId("chest-reward-card")).toHaveCount(0);
  await page.clock.runFor(3400);
  await expect(page.getByTestId("chest-reward-card")).toBeVisible();
  await page.getByTestId("chest-collect-button").click();
  await waitForApp(page);

  // 3) Odds & Rewards page shows Jackpot EP + Season 3 chests & forge table
  await page.goto("/shop/chests/odds");
  await waitForApp(page);
  await expect(page.locator("body")).toContainText("Jackpot EP");
  await expect(page.locator("body")).not.toContainText("EP Cache");
  await expect(page.getByTestId("odds-seasonal-overview")).toContainText(
    "Upgradable Season 3 Chest",
  );
  await expect(page.getByTestId("odds-upgrade-table")).toContainText(
    "Season 3 Epic Chest",
  );
});
