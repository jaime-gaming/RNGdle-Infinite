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
import {
  playWinterGame,
  parseWinterGame,
  winterGameEntropy,
  WINTER_GAME_ROUNDS,
} from "../src/winter-games.js";
import { compareSaveRichness } from "../src/cloud-save.js";
import { testProfile } from "./helpers/progress.js";

function step(state, week, choice, entropy = 0) {
  return applyProgress(state, {
    type: "winter-game-play",
    weekId: week.id,
    turn: state.rngmas.golems[week.id].gameTurns,
    choice,
    entropy,
    at: week.start + 1000,
  });
}

test("market reveals an empty lantern and stay or switch resolves against the saved star", () => {
  const winBySwitch = playWinterGame("ember", null, 0, 1);
  expect(winBySwitch.state).toMatchObject({ chosen: 0, prize: 1, revealed: 2 });
  expect(playWinterGame("ember", winBySwitch.state, "switch", 55).points).toBe(
    1,
  );
  expect(playWinterGame("ember", winBySwitch.state, "stay", 55).points).toBe(0);
  const winByStay = playWinterGame("ember", null, 0, 0);
  expect(winByStay.state.revealed).not.toBe(0);
  expect(playWinterGame("ember", winByStay.state, "stay", 0).points).toBe(1);
  expect(playWinterGame("ember", winByStay.state, "switch", 0).points).toBe(0);
});

test("vault rerolls replace the rate and stop after two; banking can win or lose", () => {
  let { state } = playWinterGame("frost", null, "start", 0);
  expect(state).toMatchObject({ rate: 1, rerolls: 2 });
  ({ state } = playWinterGame("frost", state, "reroll", 5));
  expect(state).toMatchObject({ rate: 6, rerolls: 1 });
  expect(playWinterGame("frost", state, "bank", 0).points).toBe(1);
  ({ state } = playWinterGame("frost", state, "reroll", 1));
  expect(state).toMatchObject({ rate: 2, rerolls: 0 });
  expect(() => playWinterGame("frost", state, "reroll", 0)).toThrow();
  expect(playWinterGame("frost", state, "bank", 0).points).toBe(0);
});

test("workshop peeks, protects against duplicate picks, and evaluates the order", () => {
  let { state } = playWinterGame("golem", null, "start", 0);
  expect(state).toMatchObject({ layout: [0, 1, 2], missing: 0 });
  ({ state } = playWinterGame("golem", state, 0, 0));
  ({ state } = playWinterGame("golem", state, 1, 0));
  expect(() => playWinterGame("golem", state, 1, 0)).toThrow();
  expect(playWinterGame("golem", state, 2, 0).points).toBe(1);
  expect(playWinterGame("golem", state, 0, 0).points).toBe(0);
});

test("midnight clock awards risk-weighted lights, never more than the goal", () => {
  const { state } = playWinterGame("newyear", null, "violet", 0);
  expect(playWinterGame("newyear", state, "spin", 9).points).toBe(3);
  expect(playWinterGame("newyear", state, "spin", 1).points).toBe(0);
  const week = RNGMAS_WEEKS[4];
  let player = { ...emptyProgress(), profile: testProfile };
  for (let i = 0; i < 4; i++)
    player = step(step(player, week, "violet"), week, "spin", 9);
  expect(player.rngmas.golems.newyear.gameRounds).toBe(WINTER_GAME_ROUNDS);
  expect(() => step(player, week, "violet")).toThrow(/complete/);
});

test("game state survives reload, refuses stale or out-of-window moves, and grants once", () => {
  for (const week of RNGMAS_WEEKS.slice(1)) {
    let player = { ...emptyProgress(), profile: testProfile };
    expect(() =>
      applyProgress(player, {
        type: "winter-game-play",
        weekId: week.id,
        turn: 0,
        choice: "start",
        entropy: 0,
        at: week.start - 1,
      }),
    ).toThrow();
    const firstChoice =
      week.id === "ember" ? 0 : week.id === "newyear" ? "green" : "start";
    const earlier = player;
    player = step(player, week, firstChoice);
    expect(compareSaveRichness(player, earlier)).toBe("local");
    expect(() =>
      applyProgress(player, {
        type: "winter-game-play",
        weekId: week.id,
        turn: 0,
        choice: firstChoice,
        entropy: 0,
        at: week.start + 1,
      }),
    ).toThrow(/no longer/);
    const game = player.rngmas.golems[week.id].game;
    player = parseProgress(JSON.stringify(player));
    expect(player.rngmas.golems[week.id].game).toEqual(game);
    if (week.id === "ember") player = step(player, week, "stay");
    if (week.id === "frost") {
      player = step(player, week, "reroll", 5);
      player = step(player, week, "bank");
    }
    if (week.id === "golem") {
      player = step(player, week, 0);
      player = step(player, week, 1);
      player = step(player, week, 2);
    }
    if (week.id === "newyear") player = step(player, week, "spin", 0);
    expect(player.rngmas.golems[week.id].gameRounds).toBe(1);
    player.rngmas.golems[week.id].gameRounds = WINTER_GAME_ROUNDS;
    expect(winterReadyCount(player.rngmas, week.start + 1000)).toBeGreaterThan(
      0,
    );
    const claimed = applyProgress(player, {
      type: "claim-winter-week",
      at: week.start + 1000,
    });
    expect(claimed.owned).toContain(week.reward);
    expect(() =>
      applyProgress(claimed, {
        type: "claim-winter-week",
        at: week.start + 1000,
      }),
    ).toThrow(/already/);
  }
});

test("malformed minigame state repairs safely, old five-round receipts stay claimable", () => {
  expect(
    parseWinterGame("ember", {
      phase: "market",
      chosen: 0,
      prize: 1,
      revealed: 1,
    }),
  ).toEqual({ phase: "idle", last: "" });
  const raw = emptyProgress();
  raw.rngmas.golems.ember = {
    ...raw.rngmas.golems.ember,
    gameRounds: 5,
    gameTurns: "bad",
    game: { phase: "market", prize: 99 },
  };
  delete raw.rngmas.golems.ember.gameTurns;
  const parsed = parseProgress(JSON.stringify(raw));
  expect(parsed.rngmas.golems.ember).toMatchObject({
    gameRounds: WINTER_GAME_ROUNDS,
    gameTurns: 0,
    game: { phase: "idle" },
  });
  expect(
    winterReadyCount(parsed.rngmas, RNGMAS_WEEKS[1].start + 1),
  ).toBeGreaterThan(0);
});

test("secure entropy rejects the uneven tail", () => {
  const draws = [1000000, 999900, 22];
  expect(winterGameEntropy(() => draws.shift())).toBe(22);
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

test("the market's hidden star is uniform and switching wins two thirds of placements", () => {
  let stayed = 0;
  let switched = 0;
  for (let entropy = 0; entropy < 180; entropy++) {
    const { state } = playWinterGame("ember", null, 0, entropy);
    stayed += playWinterGame("ember", state, "stay", 0).points;
    switched += playWinterGame("ember", state, "switch", 0).points;
  }
  expect(stayed).toBe(60);
  expect(switched).toBe(120);
});

test("legacy partial puzzle progress keeps the same fraction of the new goal", () => {
  const raw = emptyProgress();
  raw.rngmas.golems.ember.gameRounds = 3;
  delete raw.rngmas.golems.ember.gameTurns;
  const loaded = parseProgress(JSON.stringify(raw));
  expect(loaded.rngmas.golems.ember.gameRounds).toBe(6);
  expect(
    parseProgress(JSON.stringify(loaded)).rngmas.golems.ember.gameRounds,
  ).toBe(6);
});
