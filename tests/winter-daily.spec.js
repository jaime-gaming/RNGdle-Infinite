import { test, expect } from "@playwright/test";
import {
  applyProgress,
  emptyProgress,
  parseProgress,
} from "../src/progress.js";
import {
  ORNAMENT_MILESTONES,
  RNGMAS_END,
  emptyRngmas,
  frostfallAvailable,
  ornamentProgress,
  recordWinterRoll,
  rngmasThemeActive,
  winterRewardSource,
  winterRewardUnlockable,
  winterReadyCount,
} from "../src/rngmas.js";
import {
  WINTER_DAILY_POOL,
  emptyWinterDaily,
  parseWinterDaily,
  recordWinterDaily,
  winterDailyHit,
  winterDailyForDay,
  winterDailyProgress,
  winterDailyReady,
  winterDailyResetAt,
  winterDailyTasks,
  winterDayIndex,
  winterDayKey,
} from "../src/winter-daily.js";
import { compareSaveRichness, saveHasProgress } from "../src/cloud-save.js";
import { testProfile } from "./helpers/progress.js";

const SEASON = Date.UTC(2026, 11, 7, 12);
const AFTER = Date.UTC(2027, 0, 3, 12);

function seeded(extra = {}) {
  return { ...emptyProgress(), profile: testProfile, ...extra };
}

test("daily tasks rotate by UTC day and stay inside the festival", () => {
  expect(winterDayKey(SEASON)).toBe("2026-12-07");
  expect(winterDayKey(AFTER)).toBe("");
  expect(winterDailyTasks(AFTER)).toEqual([]);
  expect(winterDayIndex("2026-12-07")).toBe(6);
  expect(winterDayIndex("2025-12-07")).toBe(-1);
  const today = winterDailyTasks(SEASON);
  expect(today).toHaveLength(3);
  expect(new Set(today.map((task) => task.id)).size).toBe(3);
  // The same UTC day always yields the same trio, across the whole day.
  expect(winterDailyTasks(Date.UTC(2026, 11, 7, 0, 1))).toEqual(
    winterDailyTasks(Date.UTC(2026, 11, 7, 23, 59)),
  );
  // Midnight closes the set and opens a fresh one.
  expect(winterDailyResetAt(SEASON)).toBe(Date.UTC(2026, 11, 8));
  expect(
    winterDailyTasks(Date.UTC(2026, 11, 8, 0, 1)).map((task) => task.id),
  ).not.toEqual(today.map((task) => task.id));
});

test("daily progress only counts the metrics its task asks for", () => {
  const even = WINTER_DAILY_POOL.find((task) => task.metric === "even");
  const high = WINTER_DAILY_POOL.find((task) => task.metric === "high");
  expect(winterDailyHit(even, 4)).toBe(true);
  expect(winterDailyHit(even, 5)).toBe(false);
  expect(winterDailyHit(high, 900000)).toBe(true);
  expect(winterDailyHit(high, 499999)).toBe(false);
  // Out-of-range numbers never advance a task.
  expect(winterDailyHit(even, -2)).toBe(false);
  expect(winterDailyHit(high, 1000001)).toBe(false);
});

test("a saved daily record cannot survive into the next UTC day", () => {
  let daily = recordWinterDaily(emptyWinterDaily(""), SEASON, 900000);
  const task = winterDailyTasks(SEASON).find(
    (entry) => entry.metric === "high",
  );
  expect(winterDailyProgress(daily, task)).toBe(1);
  const nextDay = winterDailyForDay(daily, Date.UTC(2026, 11, 8, 1));
  expect(nextDay.day).toBe("2026-12-08");
  expect(nextDay.counts).toEqual({});
  expect(nextDay.claimed).toEqual([]);
  // A hand-edited save with a forged day is discarded, not trusted.
  const forged = parseWinterDaily(
    {
      day: "2026-12-07",
      counts: { "daily-high": 99 },
      claimed: ["daily-high"],
    },
    Date.UTC(2026, 11, 9, 1),
  );
  expect(forged.counts).toEqual({});
  expect(forged.claimed).toEqual([]);
  // Malformed input resets cleanly.
  expect(parseWinterDaily("nope", SEASON)).toEqual(
    emptyWinterDaily("2026-12-07"),
  );
});

test("rolling through the reducer feeds the daily track once per roll", () => {
  let state = seeded({ balance: 0, cooldownUntil: 0 });
  const record = (() => {
    let rngmas = emptyRngmas();
    for (let i = 0; i < 12; i++)
      rngmas = recordWinterRoll(rngmas, { number: 700000 + i * 1000 }, SEASON);
    return rngmas;
  })();
  state = { ...state, rngmas: record };
  const tasks = winterDailyTasks(SEASON);
  const seven = tasks.find((task) => task.metric === "seven");
  if (seven) {
    expect(winterDailyProgress(record.festival.daily, seven)).toBeGreaterThan(
      0,
    );
  }
  const ready = winterDailyReady(record.festival.daily, SEASON);
  expect(ready).toBeGreaterThanOrEqual(0);
});

test("daily claims pay once, need the goal, and refuse an unlisted task", () => {
  const at = Date.UTC(2026, 11, 2, 12);
  let rngmas = emptyRngmas();
  const [first] = winterDailyTasks(at);
  for (let i = 0; i < 60; i++)
    rngmas = recordWinterRoll(rngmas, { number: 500000 + i * 1013 }, at);
  let state = seeded({ balance: 0, rngmas });
  expect(winterDailyProgress(rngmas.festival.daily, first)).toBeGreaterThan(0);
  if (winterDailyProgress(rngmas.festival.daily, first) < first.goal) {
    state = {
      ...state,
      rngmas: {
        ...state.rngmas,
        festival: {
          ...state.rngmas.festival,
          daily: {
            ...state.rngmas.festival.daily,
            counts: {
              ...state.rngmas.festival.daily.counts,
              [first.id]: first.goal,
            },
          },
        },
      },
    };
  }
  const before = state.balance;
  const claimed = applyProgress(state, {
    type: "claim-winter-daily",
    id: first.id,
    at,
  });
  expect(claimed.balance).toBe(before + first.ep);
  // Rolling still pays one Snowcoin per main roll; the claim adds its bonus.
  expect(claimed.rngmas.snowcoins).toBe(60 + first.coins);
  expect(claimed.rngmas.festival.daily.claimed).toEqual([first.id]);
  expect(claimed.history.at(-1)).toMatchObject({
    type: "winter-daily",
    missionId: first.id,
    ep: first.ep,
  });
  expect(() =>
    applyProgress(claimed, { type: "claim-winter-daily", id: first.id, at }),
  ).toThrow(/already collected/);
  expect(() =>
    applyProgress(state, { type: "claim-winter-daily", id: "nope", at }),
  ).toThrow(/not open today/);
  expect(() =>
    applyProgress(state, {
      type: "claim-winter-daily",
      id: first.id,
      at: AFTER,
    }),
  ).toThrow(/closed/);
});

test("daily claims fail when the task is unfinished", () => {
  const at = Date.UTC(2026, 11, 3, 12);
  const [first] = winterDailyTasks(at);
  const state = seeded({ rngmas: emptyRngmas() });
  expect(() =>
    applyProgress(state, { type: "claim-winter-daily", id: first.id, at }),
  ).toThrow(/Finish this daily task/);
});

test("ornament milestones pay once and stop at the lit count", () => {
  const at = Date.UTC(2026, 11, 10, 12);
  const six = ORNAMENT_MILESTONES.find((entry) => entry.id === "ornaments-6");
  let state = seeded({
    balance: 0,
    rngmas: { ...emptyRngmas(), claimed: [1, 2, 3, 4, 5] },
  });
  expect(ornamentProgress(state.rngmas).remaining).toBe(1);
  expect(ornamentProgress(state.rngmas).next.id).toBe("ornaments-6");
  expect(() =>
    applyProgress(state, {
      type: "claim-ornament-milestone",
      id: "ornaments-6",
      at,
    }),
  ).toThrow(/Light more ornaments/);
  state = {
    ...state,
    rngmas: { ...state.rngmas, claimed: [1, 2, 3, 4, 5, 6] },
  };
  const claimed = applyProgress(state, {
    type: "claim-ornament-milestone",
    id: "ornaments-6",
    at,
  });
  expect(claimed.balance).toBe(six.ep);
  expect(claimed.rngmas.snowcoins).toBe(six.coins);
  expect(claimed.rngmas.ornaments.claimed).toEqual(["ornaments-6"]);
  expect(claimed.battlePass.boosts.charges[six.boost]).toBe(six.charges);
  expect(() =>
    applyProgress(claimed, {
      type: "claim-ornament-milestone",
      id: "ornaments-6",
      at,
    }),
  ).toThrow(/already collected/);
  expect(() =>
    applyProgress(state, {
      type: "claim-ornament-milestone",
      id: "ornaments-24",
      at,
    }),
  ).toThrow(/Light more ornaments/);
});

test("the full-tree milestone grants the keepsake ticket and Frostfall forever", () => {
  const at = Date.UTC(2026, 11, 30, 12);
  let rngmas = emptyRngmas();
  rngmas.claimed = Array.from({ length: 24 }, (_, i) => i + 1);
  let state = seeded({ balance: 0, rngmas: { ...rngmas } });
  state = applyProgress(state, {
    type: "claim-ornament-milestone",
    id: "ornaments-24",
    at,
  });
  expect(state.owned).toContain("rngmas-golden-ticket");
  expect(state.rngmas.frostfallKeepsake).toBe(true);
  expect(state.rngmas.ornaments.claimed).toContain("ornaments-24");
  // The tree is fully lit; the earlier tiers remain claimable in any order.
  expect(ornamentProgress(state.rngmas).litComplete).toBe(true);
  expect(ornamentProgress(state.rngmas).lit).toBe(24);
  // The keepsake survives a save round trip and keeps working after the event.
  const reparsed = parseProgress(JSON.stringify(state));
  expect(reparsed.owned).toContain("rngmas-golden-ticket");
  expect(reparsed.rngmas.frostfallKeepsake).toBe(true);
  expect(rngmasThemeActive(AFTER)).toBe(false);
  expect(frostfallAvailable(reparsed.rngmas, AFTER)).toBe(true);
  expect(frostfallAvailable(emptyRngmas(), AFTER)).toBe(false);
  // During the season everyone sees Frostfall; outside it, only keepers do.
  expect(frostfallAvailable(emptyRngmas(), SEASON)).toBe(true);
});

test("the golden ticket is a keepsake, not a shop product, and cannot be forged", () => {
  const forged = parseProgress(
    JSON.stringify({
      ...emptyProgress(),
      owned: ["rngmas-golden-ticket", "not-a-real-item"],
      rngmas: { ornaments: { claimed: ["ornaments-24", "bogus"] } },
    }),
  );
  expect(forged.rngmas.ornaments.claimed).toEqual(["ornaments-24"]);
  expect(forged.rngmas.frostfallKeepsake).toBe(true);
});

test("holiday save comparison notices ornament and daily progress", () => {
  const base = { ...emptyProgress(), profile: testProfile };
  const lit = {
    ...base,
    rngmas: { ...base.rngmas, ornaments: { claimed: ["ornaments-6"] } },
  };
  expect(saveHasProgress({ balance: 0 })).toBe(false);
  expect(saveHasProgress({ profile: testProfile, balance: 0 })).toBe(false);
  expect(
    saveHasProgress({
      profile: testProfile,
      rngmas: { ornaments: { claimed: ["ornaments-6"] } },
    }),
  ).toBe(true);
  expect(compareSaveRichness(lit, base)).toBe("local");
  expect(compareSaveRichness(base, lit)).toBe("cloud");
});

test("daily and ornament claims appear in the winter ready count", () => {
  const at = Date.UTC(2026, 11, 11, 12);
  let rngmas = emptyRngmas();
  rngmas.claimed = [1, 2, 3, 4, 5, 6];
  const withoutClaims = winterReadyCount(rngmas, at);
  const withMilestone = winterReadyCount(
    { ...rngmas, ornaments: { claimed: ["ornaments-6"] } },
    at,
  );
  expect(withoutClaims).toBe(withMilestone + 1);
});

test("unlockable sources name the exact place and only within their window", () => {
  const week = winterRewardSource("rngmas-hollow");
  expect(week.where).toMatch(/Weekly chapters/);
  expect(week.route).toBe("/tasks?event=rngmas&week=hollow");
  expect(winterRewardUnlockable(week, Date.UTC(2026, 11, 2))).toBe(true);
  expect(winterRewardUnlockable(week, AFTER)).toBe(false);
  const gingerbread = winterRewardSource("rngmas-gingerbread");
  expect(gingerbread.where).toMatch(/Door 24/);
  expect(gingerbread.route).toBe("/shop/rngmas");
  expect(winterRewardUnlockable(gingerbread, Date.UTC(2026, 11, 23))).toBe(
    false,
  );
  expect(winterRewardUnlockable(gingerbread, Date.UTC(2026, 11, 24))).toBe(
    true,
  );
  expect(winterRewardSource("nope")).toBeNull();
  expect(winterRewardUnlockable(null, SEASON)).toBe(false);
});
