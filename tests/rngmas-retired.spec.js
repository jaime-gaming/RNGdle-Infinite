import { test, expect } from "@playwright/test";
import {
  applyProgress,
  emptyProgress,
  parseAndRepairProgress,
  preservePermanentCosmetics,
} from "../src/progress.js";
import { seedProgress, testProfile } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

test("retired RNGmas saves keep permanent cosmetics (including Frostbound aura), history, and internal participation flag while dropping Frostfall keepsake theme", () => {
  const raw = JSON.stringify({
    ...emptyProgress(),
    profile: testProfile,
    owned: ["rngmas-star", "rngmas-frost", "pass-snowglobe"],
    rngmas: {
      id: "rngmas-2026",
      claimed: [1, 24],
      finale: true,
      frostfallKeepsake: true,
      snowcoins: 80,
    },
    history: [
      {
        id: "adv:1",
        type: "advent-claim",
        at: Date.UTC(2026, 11, 1, 8),
        day: 1,
        ep: 10_000,
      },
      {
        id: "wd:1",
        type: "winter-daily",
        at: Date.UTC(2026, 11, 2, 8),
        missionId: "d1",
        name: "Daily snow",
        ep: 5_000,
        coins: 5,
      },
      {
        id: "wo:24",
        type: "winter-ornament",
        at: Date.UTC(2026, 11, 24, 8),
        milestoneId: "ornaments-24",
        ep: 100_000,
        coins: 20,
      },
    ],
  });

  const parsed = parseAndRepairProgress(raw).progress;
  expect(parsed.rngmas.participant).toBe(true);
  expect(parsed.rngmas.frostfallKeepsake).toBeUndefined();
  expect(parsed.events["rngmas-2026"]).toEqual({
    at: Date.UTC(2026, 11, 1, 8),
  });
  expect(parsed.owned).toEqual(
    expect.arrayContaining([
      "rngmas-star",
      "rngmas-frost",
      "rngmas-gingerbread",
      "rngmas-golden-ticket",
      "pass-snowglobe",
    ]),
  );
  expect(parsed.history).toHaveLength(3);

  const preserved = preservePermanentCosmetics(parsed, {
    ...emptyProgress(),
    profile: testProfile,
  });
  expect(preserved.owned).toContain("rngmas-frost");
  expect(preserved.events["rngmas-2026"]).toEqual({
    at: Date.UTC(2026, 11, 1, 8),
  });

  const fresh = applyProgress(
    { ...emptyProgress(), profile: testProfile },
    {
      type: "complete",
      id: "roll:after-retirement",
      source: "online",
      at: Date.UTC(2026, 11, 15, 12),
      result: { number: 1234, totalEP: 5000, tier: "common", badges: [] },
      cooldownUntil: 0,
    },
  );
  expect(fresh.events["rngmas-2026"]).toBeUndefined();
});

test("Frostfall keepsake theme is removed from Appearance while keeping no active RNGmas UI", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: testProfile,
    owned: ["rngmas-frost"],
    rngmas: {
      id: "rngmas-2026",
      participant: true,
      auras: ["rngmas-frost"],
      skins: [],
      retired: true,
    },
  });
  await page.goto("/shop");
  await waitForApp(page);
  await expect(page.locator('[data-shelf="rngmas"]')).toHaveCount(0);
  await page.getByRole("button", { name: /^Appearance/i }).click();
  await expect(
    page.getByRole("menuitemradio", { name: /Frostfall/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("menuitemcheckbox", { name: /Frostfall mode/i }),
  ).toHaveCount(0);
});
