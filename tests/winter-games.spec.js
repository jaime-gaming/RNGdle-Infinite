import { test, expect } from "@playwright/test";
import {
  applyProgress,
  emptyProgress,
  parseProgress,
} from "../src/progress.js";
import {
  RNGMAS_WEEKS,
  recordWinterRoll,
  winterReadyCount,
  GOLEM_SMASH_COST,
} from "../src/rngmas.js";
import { winterGameRound, WINTER_GAME_ROUNDS } from "../src/winter-games.js";
import { compareSaveRichness } from "../src/cloud-save.js";
import { testProfile } from "./helpers/progress.js";

test("puzzles validate the active chapter and rounds, persist and grant once", () => {
  for (const week of RNGMAS_WEEKS.slice(1)) {
    let state = { ...emptyProgress(), profile: testProfile };
    const at = week.start + 1000;
    const answer = winterGameRound(week.id, 0).answer;
    expect(() =>
      applyProgress(state, {
        type: "winter-game-answer",
        weekId: week.id,
        round: 0,
        answer,
        at: week.start - 1,
      }),
    ).toThrow();
    expect(() =>
      applyProgress(state, {
        type: "winter-game-answer",
        weekId: week.id,
        round: 0,
        answer: (answer + 1) % 3,
        at,
      }),
    ).toThrow(/Try/);
    const previous = state;
    state = applyProgress(state, {
      type: "winter-game-answer",
      weekId: week.id,
      round: 0,
      answer,
      at,
    });
    expect(compareSaveRichness(state, previous)).toBe("local");
    expect(() =>
      applyProgress(state, {
        type: "winter-game-answer",
        weekId: week.id,
        round: 0,
        answer,
        at,
      }),
    ).toThrow(/no longer/);
    state = parseProgress(JSON.stringify(state));
    for (let round = 1; round < WINTER_GAME_ROUNDS; round++) {
      state = applyProgress(state, {
        type: "winter-game-answer",
        weekId: week.id,
        round,
        answer: winterGameRound(week.id, round).answer,
        at,
      });
    }
    expect(winterReadyCount(state.rngmas, at)).toBeGreaterThan(0);
    const claimed = applyProgress(state, { type: "claim-winter-week", at });
    expect(claimed.owned).toContain(week.reward);
    expect(claimed.rngmas.golems[week.id].defeated).toBe(true);
    expect(() =>
      applyProgress(claimed, { type: "claim-winter-week", at }),
    ).toThrow(/already/);
  }
});

test("batch strikes preserve HP and price and spend one per online result", () => {
  const week = RNGMAS_WEEKS[0];
  const at = week.start + 1000;
  let state = {
    ...emptyProgress(),
    balance: GOLEM_SMASH_COST * 5,
    profile: testProfile,
  };
  state = applyProgress(state, { type: "golem-smash", quantity: 5, at });
  expect(state.balance).toBe(0);
  state = parseProgress(JSON.stringify(state));
  let record = state.rngmas;
  for (let i = 0; i < 5; i++)
    record = recordWinterRoll(record, { number: 123456 }, at);
  expect(record.golems.hollow).toMatchObject({
    damage: 617280,
    strikes: 5,
    queued: 0,
    armed: false,
  });
  const nearFinish = {
    ...state.rngmas,
    golems: {
      ...state.rngmas.golems,
      hollow: { ...state.rngmas.golems.hollow, damage: week.hp - 1 },
    },
  };
  expect(
    recordWinterRoll(nearFinish, { number: 2 }, at).golems.hollow,
  ).toMatchObject({ damage: week.hp, queued: 0, armed: false });
  expect(week.hp).toBe(25000000);
  expect(
    recordWinterRoll(record, { number: 123456 }, at).golems.hollow.damage,
  ).toBe(617280);
});
