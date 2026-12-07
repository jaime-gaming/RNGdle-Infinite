import { test, expect, pauseClockAt } from "./helpers/clock.js";
import {
  emptyProgress,
  applyProgress,
  parseProgress,
} from "../src/progress.js";
import {
  passRewardsFor,
  emptyBattlePass,
  BATTLE_PASS_MAX_XP,
} from "../src/battle-pass.js";
import { seedProgress, testProfile } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

const season3At = Date.UTC(2027, 0, 10, 12);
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

test("the live Season 3 pass has Quiet Frost cosmetics and a non-empty EP budget", () => {
  expect(cosmetics("season-3")).toEqual([
    "pass-zero-mark",
    "pass-silver-thread",
    "pass-horizon-crown",
  ]);
  expect(cosmetics("season-3")).not.toContain("pass-snowglobe");
  expect(cosmetics("season-3")).not.toContain("pass-firstlight");
  expect(passRewardsFor("season-1")).toBe(passRewardsFor("season-3"));
  expect(passRewardsFor("season-2")).toBe(passRewardsFor("season-3"));
  for (const track of ["free", "premium"]) {
    const total = passRewardsFor("season-3").reduce(
      (sum, row) => sum + (row[track].ep ?? 0),
      0,
    );
    expect(total).toBeGreaterThan(0);
  }
});

test("claims and receipt repair restore the live season without leaking Season 3 auras to Season 2 saves", () => {
  let state = ready("season-3");
  for (const [level, track] of [
    [10, "free"],
    [20, "premium"],
    [30, "premium"],
  ]) {
    state = applyProgress(state, {
      type: "claim-pass-reward",
      level,
      track,
      at: season3At,
    });
    expect(() =>
      applyProgress(state, {
        type: "claim-pass-reward",
        level,
        track,
        at: season3At,
      }),
    ).toThrow(/not ready/);
  }
  expect(state.owned).toEqual(expect.arrayContaining(cosmetics("season-3")));
  const repaired = parseProgress(JSON.stringify({ ...state, owned: [] }));
  expect(repaired.owned).toEqual(expect.arrayContaining(cosmetics("season-3")));

  const s2Save = {
    ...ready("season-2"),
    battlePass: {
      ...emptyBattlePass(),
      seasonId: "season-2",
      xp: BATTLE_PASS_MAX_XP,
      premium: true,
      claimed: ["free-10", "premium-20", "premium-30"],
    },
    owned: [],
  };
  const repairedS2 = parseProgress(JSON.stringify(s2Save));
  expect(repairedS2.owned).toEqual(
    expect.arrayContaining([
      "pass-snowglobe",
      "pass-carillon",
      "pass-polar-crown",
    ]),
  );
  expect(repairedS2.owned).not.toContain("pass-zero-mark");
  expect(repairedS2.owned).not.toContain("pass-silver-thread");
  expect(repairedS2.owned).not.toContain("pass-horizon-crown");
});

test("the rollover opens Season 3 and archives Season 2", () => {
  const state = applyProgress(ready("season-2"), {
    type: "initialize-pass-season",
    at: season3At,
  });
  expect(state.battlePass.seasonId).toBe("season-3");
  expect(state.battlePass.claimed).toEqual([]);
  expect(state.battlePass.archive.at(-1)).toMatchObject({
    seasonId: "season-2",
  });
});

test("Quiet Frost pass displays Season 3 cosmetics only", async ({ page }) => {
  await seedProgress(page, ready("season-3"));
  await pauseClockAt(page, season3At);
  await page.goto("/pass");
  await waitForApp(page);
  await expect(
    page.getByText("Zero Mark", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Silver Thread", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Horizon Crown", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("Snowglobe", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("First Light Crown", { exact: true }),
  ).toHaveCount(0);
});
