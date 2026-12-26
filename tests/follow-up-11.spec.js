import { test, expect } from "@playwright/test";
import { BATTLE_PASS_CURRENT_SEASON } from "../src/battle-pass.js";
import {
  EVENT_BADGE_CATALOG,
  verifiedEventBadgeIds,
} from "../src/event-badges.js";
import { emptyProgress } from "../src/progress.js";
import { auraProducts } from "../src/shop-data.js";
import { TASK_METRICS, emptyTasks, periodKey } from "../src/tasks.js";
import { mockRandom } from "./helpers/random-roll.js";
import { seedProgress } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

const testProfile = {
  id: "p-fu11",
  username: "VaultKeeper11",
  createdAt: Date.UTC(2027, 0, 5),
  description: "",
};

test("event badge catalog excludes BlackFriday2026 and preview seed never forces 'Vault collector' description", async ({
  page,
}) => {
  expect(EVENT_BADGE_CATALOG.map((b) => b.id)).toEqual([
    "RNGween2026",
    "RNGmas2026",
  ]);
  const verified = verifiedEventBadgeIds({
    ...emptyProgress(),
    owned: ["blackout-2026"],
    rngmas: { participant: true, auras: ["rngmas-frost"], skins: [] },
  });
  expect(verified).toEqual(["RNGmas2026"]);
  expect(verified).not.toContain("BlackFriday2026");

  // Verify preview-seed never forces "Vault collector" and strips legacy "Vault collector" & BlackFriday2026.
  await seedProgress(page, {
    profile: {
      id: "preview-1",
      username: "VaultPreview",
      createdAt: Date.UTC(2027, 0, 2),
      description: "Vault collector",
      eventBadges: ["BlackFriday2026", "RNGmas2026"],
    },
    balance: 1000,
    totalEarned: 1000,
    owned: ["blackout-2026"],
  });
  await page.goto("/profile");
  await waitForApp(page);
  await page.evaluate(async () => {
    const mod = await import("/src/preview-seed.js");
    mod.applyPreviewAccountResources({ force: true });
  });
  await page.reload();
  await waitForApp(page);
  await expect(page.locator("#profile-description")).toHaveValue("");
  await expect(page.locator(".profile-title")).not.toContainText(
    "Black Friday",
  );
});

test("Chests outer shelf hides per-chest and total opened counts, and chest rewards visibly emerge from inside the open chest cavity", async ({
  page,
}) => {
  await page.clock.install({ time: Date.UTC(2027, 0, 5, 12, 0, 0) });
  await mockRandom(page, [0.5, 0.25]);
  await seedProgress(page, {
    profile: testProfile,
    balance: 250_000,
    totalEarned: 250_000,
    chests: {
      banked: { "chest-common": 2, "chest-s3-common": 1 },
      opened: 42,
      openedById: {
        "chest-common": 19,
        "chest-rare": 12,
        "chest-s3-common": 11,
      },
      pending: null,
    },
  });
  await page.goto("/shop/chests");
  await waitForApp(page);

  await expect(page.locator(".shop-chests-shelf")).toBeVisible();
  await expect(page.locator(".shop-chests-shelf")).not.toContainText("opened");

  await page
    .locator('[data-chest-id="chest-common"]')
    .getByRole("button", { name: "Open free chest" })
    .click();

  await expect(page.locator(".chest-opening")).toBeVisible();
  for (let i = 0; i < 6; i += 1) {
    await page.getByTestId(`chest-digit-${i}`).click();
  }
  await page.clock.runFor(1300);
  await expect(page.getByTestId("chest-vault")).toHaveAttribute(
    "aria-label",
    /Open /i,
  );
  await page.getByTestId("chest-vault").click();
  await page.clock.runFor(3500);

  const rewardCard = page.getByTestId("chest-reward-card");
  await expect(rewardCard).toBeVisible();
  // Verify the reward card is mounted inside the chest vault's emergence well.
  const insideVault = await rewardCard.evaluate((el) =>
    Boolean(el.closest(".chest-vault .chest-reward-well")),
  );
  expect(insideVault).toBe(true);
});

test("header nav ready dots render with visible size on Home before /tasks loads, and mobile More tab reflects Battle Pass ready claims", async ({
  page,
}) => {
  await page.clock.install({ time: Date.UTC(2027, 0, 5, 12, 0, 0) });
  const now = Date.UTC(2027, 0, 5, 12, 0, 0);
  const fullCounts = Object.fromEntries(TASK_METRICS.map((m) => [m, 999999]));
  await seedProgress(page, {
    profile: testProfile,
    balance: 50_000,
    totalEarned: 50_000,
    tasks: {
      ...emptyTasks(),
      daily: {
        period: periodKey("daily", now),
        counts: fullCounts,
        claimed: [],
        swaps: [],
        bonus: false,
      },
    },
    battlePass: {
      seasonId: BATTLE_PASS_CURRENT_SEASON.id,
      xp: 2500,
      premium: false,
      claimed: [],
      overflow: 0,
      boosts: { banked: {}, active: [], lastBoughtAt: 0 },
      missions: {
        day: "",
        daily: [],
        rerolled: [],
        week: "",
        weekly: [],
        claimed: [],
      },
    },
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await waitForApp(page);

  const passNavBtn = page
    .locator(".header nav button")
    .filter({ hasText: "Pass" });
  const tasksNavBtn = page
    .locator(".header nav button")
    .filter({ hasText: "Tasks" });
  const passTextBox = await passNavBtn.locator("span").boundingBox();
  const tasksTextBox = await tasksNavBtn.locator("span").boundingBox();
  const passDotBox = await passNavBtn.locator(".nav-ready-dot").boundingBox();
  const tasksDotBox = await tasksNavBtn.locator(".nav-ready-dot").boundingBox();
  expect(passDotBox?.width).toBeGreaterThanOrEqual(6);
  expect(passDotBox?.height).toBeGreaterThanOrEqual(6);
  expect(tasksDotBox?.width).toBeGreaterThanOrEqual(6);
  expect(tasksDotBox?.height).toBeGreaterThanOrEqual(6);
  expect(passDotBox.x).toBeGreaterThanOrEqual(
    passTextBox.x + passTextBox.width - 1,
  );
  expect(tasksDotBox.x).toBeGreaterThanOrEqual(
    tasksTextBox.x + tasksTextBox.width - 1,
  );

  await page.setViewportSize({ width: 390, height: 844 });
  const moreTab = page.locator(
    '.mobile-tabbar-more button[aria-controls="mobile-more-menu"]',
  );
  await expect(moreTab).toHaveAttribute("aria-label", /rewards ready/i);
  await expect(moreTab.locator(".mobile-tabbar-dot")).toBeVisible();
});

test("Light Theme preserves readable digit ink and surfaces across all 63 auras (Common through Godly)", async ({
  page,
}) => {
  const allAuraIds = auraProducts.map((a) => a.id);
  await page.addInitScript(() => {
    localStorage.setItem("rngdle-infinite-theme", "light");
  });
  await seedProgress(page, {
    profile: testProfile,
    balance: 1_000_000,
    totalEarned: 1_000_000,
    owned: allAuraIds,
    rngmas: {
      participant: true,
      auras: allAuraIds.filter(
        (id) => id.startsWith("rngmas-") || id.startsWith("winter-"),
      ),
      skins: [],
    },
    rngweenLimited: {
      auras: ["hexbound", "hollow-lantern"],
      skinEarned: true,
      finaleEarned: true,
    },
  });
  await page.goto("/settings");
  await waitForApp(page);
  await page.evaluate(() => {
    document.documentElement.removeAttribute("data-pass-theme");
    document.documentElement.dataset.theme = "light";
  });

  for (const tier of ["common", "mythic", "godly"]) {
    await page
      .locator(".wardrobe-tiers button", {
        hasText: new RegExp(`^${tier}$`, "i"),
      })
      .click();
    const audit = await page.evaluate(() => {
      const boxes = [
        ...document.querySelectorAll(
          ".wardrobe-grid .number-box[data-cosmetic]",
        ),
      ];
      return boxes.map((box) => {
        const cs = getComputedStyle(box);
        const ccs = getComputedStyle(box.querySelector(".number-box-content"));
        const boxBg =
          cs.backgroundImage !== "none"
            ? cs.backgroundImage
            : cs.backgroundColor;
        return {
          cosmetic: box.dataset.cosmetic,
          boxBg,
          textFill: ccs.webkitTextFillColor,
        };
      });
    });
    expect(audit.length).toBeGreaterThanOrEqual(63);
    for (const row of audit) {
      const isDarkSurface =
        row.boxBg.includes("rgb(8,") ||
        row.boxBg.includes("rgb(15,") ||
        row.boxBg.includes("rgb(2,") ||
        row.boxBg.includes("rgb(30,") ||
        row.boxBg.includes("rgb(28,") ||
        row.boxBg.includes("rgb(49,") ||
        row.boxBg.includes("rgb(69,") ||
        row.boxBg.includes("rgb(59,") ||
        row.boxBg.includes("repeating-linear") ||
        row.boxBg.includes("conic-gradient");
      if (isDarkSurface) {
        expect(
          row.textFill,
          `${tier} ${row.cosmetic} should keep opaque light ink on dark surface`,
        ).not.toBe("rgba(0, 0, 0, 0)");
      }
    }
  }
});

test("Chest odds & rewards inspector toggles net per-open odds and has zero horizontal overflow across mobile and desktop", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: testProfile,
    balance: 100_000,
    totalEarned: 100_000,
    owned: ["chest-brass", "prism"],
  });
  await page.goto("/shop/chests/odds");
  await waitForApp(page);

  await page
    .locator(".odds-chest-card")
    .filter({ hasText: "Mythic Chest" })
    .getByRole("button", { name: "Inspect" })
    .click();
  await expect(page.getByTestId("odds-inspector-banner")).toContainText(
    "Inspecting Mythic Chest",
  );
  await expect(page.locator('[data-odds-tier="common"]')).toContainText(
    "Below Mythic floor",
  );
  await page.getByRole("button", { name: "Show raw table weights" }).click();
  await expect(page.getByTestId("odds-inspector-banner")).toHaveCount(0);

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 840 });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("History keeps 25,000 entries, batches source:offline rolls, filters Events, and protects seasonal chest records", async ({
  page,
}) => {
  await page.clock.install({ time: Date.UTC(2027, 0, 3, 0, 0, 0) });
  const baseAt = Date.UTC(2027, 0, 3, 0, 0, 0);
  await seedProgress(page, {
    profile: testProfile,
    balance: 50_000,
    totalEarned: 50_000,
    history: [
      {
        id: "off-1",
        type: "roll",
        source: "offline",
        at: baseAt + 1000,
        number: 111111,
        tier: "common",
        ep: 1200,
        badges: [],
      },
      {
        id: "off-2",
        type: "roll",
        source: "offline",
        at: baseAt + 2000,
        number: 777777,
        tier: "rare",
        ep: 24000,
        badges: [],
      },
      {
        id: "s3-drop",
        type: "chest-drop",
        at: baseAt + 3000,
        chestId: "chest-s3-common",
        name: "Season 3 Common Chest",
      },
      {
        id: "shop-drop",
        type: "chest-drop",
        at: baseAt + 4000,
        chestId: "chest-common",
        name: "Common Chest",
      },
    ],
  });

  await page.goto("/history");
  await waitForApp(page);

  await expect(page.locator(".activity-summary")).toContainText(
    "4 of 25,000 entries kept",
  );
  await expect(page.locator(".activity-offline-group")).toContainText(
    "2 offline rolls",
  );

  await page.getByRole("button", { name: "Events", exact: true }).click();
  await expect(page.locator(".activity-event")).toHaveCount(1);
  await expect(page.locator(".activity-event")).toContainText("Season 3");

  await page.getByRole("button", { name: "All activity", exact: true }).click();
  await page.getByRole("button", { name: "Clean up", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Offline rolls (2)", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Task & shop logs (1)", exact: true }),
  ).toBeEnabled();
});
