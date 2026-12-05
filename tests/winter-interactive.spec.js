import { test, expect, pauseClockAt } from "./helpers/clock.js";
import { seedProgress } from "./helpers/progress.js";
import { readSavedProgress } from "./helpers/save.js";
import { waitForApp } from "./helpers/app.js";
import { mockRandom } from "./helpers/random-roll.js";
import { RNGMAS_WEEKS, WINTER_CABIN_OPENS } from "../src/rngmas.js";
import { WINTER_ROLL_CHALLENGES } from "../src/winter-games.js";

for (const week of RNGMAS_WEEKS.slice(1)) {
  test(`${week.name} displays a primary roll challenge`, async ({ page }) => {
    await seedProgress(page);
    await pauseClockAt(page, week.start + 3600000);
    await page.goto(`/tasks?event=rngmas&week=${week.id}`);
    await waitForApp(page);
    const challenge = page.getByRole("region", {
      name: `${week.name} roll challenge`,
    });
    await expect(challenge).toContainText(
      WINTER_ROLL_CHALLENGES[week.id].description,
    );
    await expect(
      challenge.getByRole("link", { name: /Go to Roll/ }),
    ).toBeVisible();
    await expect(challenge.getByRole("progressbar")).toHaveAttribute(
      "max",
      String(WINTER_ROLL_CHALLENGES[week.id].goal),
    );
    await expect(page.locator(".winter-game")).toHaveCount(0);
  });
}

test("compact golem stays within a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { balance: 1000000, totalEarned: 1000000 });
  await pauseClockAt(page, RNGMAS_WEEKS[0].start + 3600000);
  await page.goto("/tasks?event=rngmas&week=hollow");
  await waitForApp(page);
  const card = page.locator(".golem-compact");
  await expect(card.getByRole("button", { name: /Roll strike/ })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("a paid golem roll settles on the Tasks page and survives reload", async ({
  page,
}) => {
  await seedProgress(page, { balance: 1000000, totalEarned: 1000000 });
  await pauseClockAt(page, RNGMAS_WEEKS[0].start + 3600000);
  await mockRandom(page, [123456]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tasks?event=rngmas&week=hollow");
  await waitForApp(page);
  await page.getByRole("button", { name: /Roll strike/ }).click();
  await expect
    .poll(
      async () => (await readSavedProgress(page)).rngmas.golems.hollow.damage,
    )
    .toBe(123456);
  let saved = await readSavedProgress(page);
  expect(saved.pendingRoll).toBeNull();
  expect(saved.rngmas.golems.hollow).toMatchObject({
    strikes: 1,
    queued: 0,
    armed: false,
  });
  expect(saved.history.filter((entry) => entry.type === "roll")).toHaveLength(
    1,
  );
  await page.reload();
  await waitForApp(page);
  saved = await readSavedProgress(page);
  expect(saved.rngmas.golems.hollow.damage).toBe(123456);
  expect(saved.rngmas.golems.hollow.strikes).toBe(1);
  expect(saved.history.filter((entry) => entry.type === "roll")).toHaveLength(
    1,
  );
});

test("full-screen cabin unlocks three gifts exactly at Christmas and preserves each", async ({
  page,
}) => {
  await seedProgress(page);
  await pauseClockAt(page, WINTER_CABIN_OPENS - 1000);
  await page.goto("/shop/rngmas");
  await waitForApp(page);
  await page.getByRole("button", { name: "Gift cabin", exact: true }).click();
  const cabin = page.getByRole("dialog", { name: "The Gift Cabin" });
  await expect(cabin).toBeVisible();
  expect(
    await cabin.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height];
    }),
  ).toEqual([0, 0, 1280, 720]);
  await expect(
    cabin.getByRole("button", { name: /Locked until Christmas/ }),
  ).toBeDisabled();
  await page.clock.runFor(1100);
  await cabin
    .getByRole("button", { name: "Open present", exact: true })
    .click();
  await expect
    .poll(async () => (await readSavedProgress(page)).rngmas.cabinGifts)
    .toEqual(["ep"]);
  await cabin.getByRole("button", { name: /Snowcoin present/ }).click();
  await cabin
    .getByRole("button", { name: "Open present", exact: true })
    .click();
  await expect
    .poll(async () => (await readSavedProgress(page)).rngmas.cabinGifts)
    .toHaveLength(2);
  await cabin.getByRole("button", { name: /Surge present/ }).click();
  await cabin
    .getByRole("button", { name: "Open present", exact: true })
    .click();
  await expect
    .poll(async () => (await readSavedProgress(page)).rngmas.cabinGift)
    .toBe(true);
  const saved = await readSavedProgress(page);
  expect(saved.balance).toBe(100000);
  expect(saved.rngmas.snowcoins).toBe(25);
  expect(saved.battlePass.boosts.charges["boost-surge"]).toBe(1);
  await page.reload();
  await waitForApp(page);
  await page.getByRole("button", { name: "Gift cabin", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Present opened", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "The Gift Cabin" }),
  ).toHaveCount(0);
});

test("collection identifies unlocked cosmetics and its completion percentage", async ({
  page,
}) => {
  await seedProgress(page, { owned: ["rngmas-gingerbread"] });
  await pauseClockAt(page, RNGMAS_WEEKS[0].start + 3600000);
  await page.goto("/shop/rngmas");
  await waitForApp(page);
  await page.getByRole("button", { name: "Rewards", exact: true }).click();
  await expect(page.getByText("1 / 13 collected · 8%")).toBeVisible();
  await expect(
    page.locator('.festival-collection article[data-owned="true"]'),
  ).toContainText("Unlocked");
  await expect(
    page.locator('.festival-collection article[data-owned="false"]').first(),
  ).toContainText("Locked");
});

test("a real settled roll advances the market challenge and survives navigation", async ({
  page,
}) => {
  await seedProgress(page);
  await pauseClockAt(page, RNGMAS_WEEKS[1].start + 3600000);
  await mockRandom(page, [123456]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await waitForApp(page);
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "true",
  );
  await expect
    .poll(
      async () => (await readSavedProgress(page)).rngmas.golems.ember.rollMarks,
    )
    .toBe(1);
  await page.goto("/tasks?event=rngmas&week=ember");
  await waitForApp(page);
  await expect(
    page.getByRole("region", { name: "Christmas market roll challenge" }),
  ).toContainText("1 / 25");
  await expect(
    page.getByRole("region", { name: "Christmas market roll challenge" }),
  ).toContainText("123,456");
});

test("cabin remains usable without WebGL and reports a full boost inventory", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (
        kind === "webgl" ||
        kind === "webgl2" ||
        kind === "experimental-webgl"
      )
        return null;
      return original.call(this, kind, ...args);
    };
  });
  const { emptyProgress } = await import("../src/progress.js");
  const state = emptyProgress();
  state.battlePass.boosts.charges["boost-surge"] = 99;
  await seedProgress(page, { battlePass: state.battlePass });
  await pauseClockAt(page, WINTER_CABIN_OPENS + 1000);
  await page.goto("/shop/rngmas");
  await waitForApp(page);
  await page.getByRole("button", { name: "Gift cabin", exact: true }).click();
  const cabin = page.getByRole("dialog", { name: "The Gift Cabin" });
  await page.clock.runFor(1000);
  await expect(cabin.locator(".cabin-scene-fallback")).toContainText(
    "Select a present below.",
  );
  await cabin.getByRole("button", { name: /Surge present/ }).click();
  await cabin
    .getByRole("button", { name: "Open present", exact: true })
    .click();
  await expect(cabin.getByRole("alert")).toContainText("storage is not full");
  expect((await readSavedProgress(page)).rngmas.cabinGifts).toEqual([]);
  await cabin.getByRole("button", { name: /Golden present/ }).click();
  await cabin
    .getByRole("button", { name: "Open present", exact: true })
    .click();
  await expect
    .poll(async () => (await readSavedProgress(page)).rngmas.cabinGifts)
    .toEqual(["ep"]);
});

test("cabin fits a small phone and its gift controls remain reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seedProgress(page);
  await pauseClockAt(page, WINTER_CABIN_OPENS + 1000);
  await page.goto("/shop/rngmas");
  await waitForApp(page);
  await page.getByRole("button", { name: "Gift cabin", exact: true }).click();
  const cabin = page.getByRole("dialog", { name: "The Gift Cabin" });
  await cabin.getByRole("button", { name: /Snowcoin present/ }).click();
  await expect(
    cabin.getByRole("button", { name: /Snowcoin present/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await cabin
    .getByRole("button", { name: "Open present", exact: true })
    .click();
  await expect
    .poll(async () => (await readSavedProgress(page)).rngmas.cabinGifts)
    .toEqual(["coins"]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
