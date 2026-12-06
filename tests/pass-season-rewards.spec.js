import { test, expect, pauseClockAt } from "./helpers/clock.js";
import {
  emptyProgress,
  applyProgress,
  parseProgress,
} from "../src/progress.js";
import {
  BATTLE_PASS_REWARDS,
  passRewardsFor,
  emptyBattlePass,
  BATTLE_PASS_MAX_XP,
} from "../src/battle-pass.js";
import { seedProgress, testProfile } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

const winterAt = Date.UTC(2026, 11, 17, 12);
const dawnAt = Date.UTC(2026, 10, 25, 12);
const ready = (seasonId) => ({
  ...emptyProgress(),
  profile: testProfile,
  battlePass: {
    ...emptyBattlePass(),
    seasonId,
    xp: BATTLE_PASS_MAX_XP,
    premium: true,
  },
});
const cosmetics = (id) =>
  passRewardsFor(id)
    .flatMap((row) => [row.free, row.premium])
    .filter((reward) => reward.kind !== "ep")
    .map((reward) => reward.id);

test("the live pass has the winter cosmetics and a non-empty EP budget", () => {
  expect(cosmetics("season-2")).toEqual([
    "pass-snowglobe",
    "pass-carillon",
    "pass-polar-crown",
  ]);
  // First Light is retired, so its cosmetics are not part of the live set.
  expect(cosmetics("season-2")).not.toContain("pass-firstlight");
  expect(cosmetics("season-2")).not.toContain("pass-signal");
  // A retired season id resolves to the live track rather than a dead table.
  expect(passRewardsFor("season-1")).toBe(passRewardsFor("season-2"));
  for (const track of ["free", "premium"]) {
    const total = passRewardsFor("season-2").reduce(
      (sum, row) => sum + (row[track].ep ?? 0),
      0,
    );
    expect(total).toBeGreaterThan(0);
  }
});

test("claims and receipt repair use the saved season, not the current calendar", () => {
  let state = ready("season-2");
  for (const [level, track] of [
    [10, "free"],
    [20, "premium"],
    [30, "premium"],
  ]) {
    state = applyProgress(state, {
      type: "claim-pass-reward",
      level,
      track,
      at: winterAt,
    });
    expect(() =>
      applyProgress(state, {
        type: "claim-pass-reward",
        level,
        track,
        at: winterAt,
      }),
    ).toThrow(/not ready/);
  }
  expect(state.owned).toEqual(expect.arrayContaining(cosmetics("season-2")));
  // Wiping the owned list must not matter: saved receipts bring the cosmetics
  // back, and only the live season's own cosmetics come back.
  const repaired = parseProgress(JSON.stringify({ ...state, owned: [] }));
  expect(repaired.owned).toEqual(expect.arrayContaining(cosmetics("season-2")));
});

test("the rollover opens RNGmas without paying a retired track", () => {
  const state = applyProgress(ready("season-1"), {
    type: "initialize-pass-season",
    at: winterAt,
  });
  expect(state.battlePass.seasonId).toBe("season-2");
  // The finished save paid out before the switch, so the cosmetics are owned.
  expect(state.owned).toEqual(expect.arrayContaining(cosmetics("season-2")));
  // Claim keys belong to the season that paid them, so the new track starts
  // with an empty list and every RNGmas reward is earnable again.
  expect(state.battlePass.claimed).toEqual([]);
  expect(state.battlePass.archive.at(-1)).toMatchObject({
    seasonId: "season-1",
  });
});

test("RNGmas pass shows only winter cosmetics and renders their ornaments", async ({
  page,
}) => {
  await seedProgress(page, ready("season-2"));
  await pauseClockAt(page, winterAt);
  await page.goto("/pass");
  await waitForApp(page);
  await expect(
    page.getByText("Snowglobe", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Midnight Carillon", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Polar Crown", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("First Light Crown", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Prism Axolotl", { exact: true })).toHaveCount(0);
  for (const [level, track, id] of [
    [10, "free", "pass-snowglobe"],
    [20, "premium", "pass-carillon"],
    [30, "premium", "pass-polar-crown"],
  ]) {
    await page
      .getByRole("button", { name: `Inspect level ${level} ${track} reward` })
      .click();
    await expect(
      page.locator(`[data-cosmetic="${id}"] .rngmas-aura`).first(),
    ).toBeAttached();
    await page.getByRole("button", { name: "Close reward details" }).click();
  }
});
