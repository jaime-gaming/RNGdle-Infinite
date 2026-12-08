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
    .filter((reward) => reward.kind !== "ep" && reward.kind !== "chest")
    .map((reward) => reward.id);

test("the live Season 3 pass has Chests, Chests, Chests! rewards and Season 3 Chests at level 30", () => {
  expect(cosmetics("season-3")).toEqual([
    "pass-zero-mark",
    "pass-silver-thread",
  ]);
  const level30 = passRewardsFor("season-3").find((row) => row.level === 30);
  expect(level30.free).toMatchObject({
    kind: "chest",
    chestId: "chest-s3-upgradable",
    count: 1,
    upgradable: true,
  });
  expect(level30.premium).toMatchObject({
    kind: "chest",
    chestId: "chest-s3-upgradable",
    count: 1,
    upgradable: true,
  });
  const freeChests = passRewardsFor("season-3").filter(
    (row) => row.free.kind === "chest",
  );
  const premiumChests = passRewardsFor("season-3").filter(
    (row) => row.premium.kind === "chest",
  );
  expect(freeChests.length).toBeGreaterThanOrEqual(4);
  expect(premiumChests.length).toBeGreaterThanOrEqual(6);
  for (const row of [
    ...freeChests.map((r) => r.free),
    ...premiumChests.map((r) => r.premium),
  ]) {
    expect(row.chestId).toMatch(/^chest-s3-/);
  }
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
    [30, "free"],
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
  expect(state.owned).not.toContain("chest-s3-upgradable");
  expect(state.chests.banked["chest-s3-upgradable"]).toBe(2);
  const repaired = parseProgress(JSON.stringify({ ...state, owned: [] }));
  expect(repaired.owned).toEqual(expect.arrayContaining(cosmetics("season-3")));
  expect(repaired.owned).not.toContain("chest-s3-upgradable");
  expect(repaired.chests.banked["chest-s3-upgradable"]).toBe(2);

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

test("Season 3 pass displays Chests, Chests, Chests! rewards only", async ({
  page,
}) => {
  await seedProgress(page, ready("season-3"));
  await pauseClockAt(page, season3At);
  await page.goto("/pass");
  await waitForApp(page);
  await expect(
    page.getByText("Vault Latch", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Gilded Seam", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.locator(".pass-reward-name", { hasText: "Season 3 Chest" }).first(),
  ).toBeVisible();
  await expect(page.getByText("Snowglobe", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("First Light Crown", { exact: true }),
  ).toHaveCount(0);
});
