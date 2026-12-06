import { randomNumber } from "./random.js";

export const WINTER_GAME_ROUNDS = 10;
export const WINTER_ENTROPY_LIMIT = 999900;
export function winterGameEntropy(random = randomNumber) {
  let value;
  do value = random();
  while (value >= WINTER_ENTROPY_LIMIT);
  return value;
}
export const WORKSHOP_SYMBOLS = ["Star", "Bell", "Tree"];
export const COUNTDOWN_BETS = [
  { id: "green", label: "Evergreen · 0–4", min: 0, max: 4, points: 1 },
  { id: "gold", label: "Gold · 5–7", min: 5, max: 7, points: 2 },
  { id: "violet", label: "Violet · 8–9", min: 8, max: 9, points: 3 },
];
const index = (value, max) =>
  Number.isInteger(value) && value >= 0 && value < max;
const arraysEqual = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

export function parseWinterGame(id, value) {
  const idle = { phase: "idle", last: "" };
  if (!value || typeof value !== "object" || Array.isArray(value)) return idle;
  const last = typeof value.last === "string" ? value.last.slice(0, 160) : "";
  if (value.phase === "idle") return { phase: "idle", last };
  if (
    id === "ember" &&
    value.phase === "market" &&
    index(value.chosen, 3) &&
    index(value.prize, 3) &&
    index(value.revealed, 3) &&
    value.revealed !== value.chosen &&
    value.revealed !== value.prize
  )
    return {
      phase: "market",
      last,
      chosen: value.chosen,
      prize: value.prize,
      revealed: value.revealed,
    };
  if (
    id === "frost" &&
    value.phase === "exchange" &&
    Number.isInteger(value.rate) &&
    value.rate >= 1 &&
    value.rate <= 6 &&
    index(value.rerolls, 3)
  )
    return {
      phase: "exchange",
      last,
      rate: value.rate,
      rerolls: value.rerolls,
    };
  if (
    id === "golem" &&
    ["workshop-peek", "workshop-pick"].includes(value.phase) &&
    Array.isArray(value.layout) &&
    arraysEqual([...value.layout].sort(), [0, 1, 2]) &&
    index(value.missing, 3) &&
    (value.phase === "workshop-peek" || index(value.peek, 3)) &&
    Array.isArray(value.picks) &&
    value.picks.length <= 1 &&
    (value.phase !== "workshop-peek" || value.picks.length === 0) &&
    value.picks.every((v) => index(v, 3))
  )
    return {
      phase: value.phase,
      last,
      layout: value.layout.slice(),
      missing: value.missing,
      peek: value.phase === "workshop-pick" ? value.peek : null,
      picks: value.picks.slice(),
    };
  if (
    id === "newyear" &&
    value.phase === "countdown" &&
    COUNTDOWN_BETS.some((bet) => bet.id === value.bet)
  )
    return { phase: "countdown", last, bet: value.bet };
  return idle;
}

export function playWinterGame(id, current, choice, entropy) {
  if (
    !Number.isSafeInteger(entropy) ||
    entropy < 0 ||
    entropy >= WINTER_ENTROPY_LIMIT
  )
    throw new Error("A secure random draw is required.");
  const state = parseWinterGame(id, current);
  const fail = () => {
    throw new Error("That move is not available. Try again.");
  };
  const finished = (points, last) => ({
    state: { phase: "idle", last },
    points,
  });
  if (id === "ember") {
    if (state.phase === "idle" && index(choice, 3)) {
      const prize = entropy % 3;
      const empty = [0, 1, 2].filter((i) => i !== choice && i !== prize);
      return {
        state: {
          phase: "market",
          last: "",
          chosen: choice,
          prize,
          revealed: empty[Math.floor(entropy / 3) % empty.length],
        },
        points: 0,
      };
    }
    if (state.phase !== "market" || !["stay", "switch"].includes(choice))
      return fail();
    const selected =
      choice === "stay"
        ? state.chosen
        : [0, 1, 2].find((i) => i !== state.chosen && i !== state.revealed);
    return finished(
      selected === state.prize ? 1 : 0,
      `Lantern ${state.prize + 1} held the star. ${selected === state.prize ? "Found it!" : "The star got away."}`,
    );
  }
  if (id === "frost") {
    if (state.phase === "idle" && choice === "start")
      return {
        state: {
          phase: "exchange",
          last: "",
          rate: (entropy % 6) + 1,
          rerolls: 2,
        },
        points: 0,
      };
    if (state.phase !== "exchange") return fail();
    if (choice === "reroll" && state.rerolls > 0)
      return {
        state: {
          ...state,
          rate: (entropy % 6) + 1,
          rerolls: state.rerolls - 1,
        },
        points: 0,
      };
    if (choice !== "bank") return fail();
    return finished(
      state.rate >= 5 ? 1 : 0,
      `Rate ${state.rate}: ${state.rate >= 5 ? "the ice vault opened!" : "too low for the vault."}`,
    );
  }
  if (id === "golem") {
    if (state.phase === "idle" && choice === "start") {
      const permutations = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ];
      return {
        state: {
          phase: "workshop-peek",
          last: "",
          layout: permutations[entropy % 6],
          missing: Math.floor(entropy / 6) % 3,
          peek: null,
          picks: [],
        },
        points: 0,
      };
    }
    if (state.phase === "workshop-peek" && index(choice, 3))
      return {
        state: { ...state, phase: "workshop-pick", peek: choice },
        points: 0,
      };
    if (
      state.phase !== "workshop-pick" ||
      !index(choice, 3) ||
      state.picks.includes(choice)
    )
      return fail();
    const picks = [...state.picks, choice];
    if (picks.length === 1) return { state: { ...state, picks }, points: 0 };
    const won = picks.every((i) => state.layout[i] !== state.missing);
    const contents = state.layout.map((i) => WORKSHOP_SYMBOLS[i]).join(" · ");
    return finished(
      won ? 1 : 0,
      `Crates: ${contents}. ${won ? "The order is wrapped!" : "Wrong ingredients; try another order."}`,
    );
  }
  if (id === "newyear") {
    if (
      state.phase === "idle" &&
      COUNTDOWN_BETS.some((bet) => bet.id === choice)
    )
      return {
        state: { phase: "countdown", last: "", bet: choice },
        points: 0,
      };
    if (state.phase !== "countdown" || choice !== "spin") return fail();
    const bet = COUNTDOWN_BETS.find((item) => item.id === state.bet);
    const second = entropy % 10;
    const points = second >= bet.min && second <= bet.max ? bet.points : 0;
    return finished(
      points,
      `Clock stopped at ${second}. ${points ? `+${points} light${points === 1 ? "" : "s"}!` : "No lights this time."}`,
    );
  }
  return fail();
}

export function winterChapterReady(record, week) {
  if (!week) return false;
  const entry = record?.golems?.[week.id];
  return (
    week.metric !== "damage" &&
    ((entry?.gameRounds ?? 0) >= WINTER_GAME_ROUNDS ||
      (entry?.rollMarks ?? 0) >=
        (WINTER_ROLL_CHALLENGES[week.id]?.goal ?? Infinity))
  );
}

// Weekly challenges advance only on settled primary online rolls. Legacy
// minigame receipts remain valid but are not offered to new players.
export const WINTER_ROLL_CHALLENGES = {
  ember: {
    goal: 25,
    title: "Lantern deliveries",
    description: "Deliver 25 even-numbered rolls to the market lanterns.",
  },
  frost: {
    goal: 6,
    title: "Frost signatures",
    description: "Find 6 rolls ending in 5 to stamp the exchange ledger.",
  },
  golem: {
    goal: 15,
    title: "Matching ribbons",
    description: "Find 15 rolls with a pair of identical adjacent digits.",
  },
  newyear: {
    goal: 20,
    title: "Midnight stars",
    description: "Find 20 rolls of 750,000 or higher to light the countdown.",
  },
};
export function winterRollChallengeHit(id, number) {
  if (!Number.isInteger(number) || number < 0 || number > 1000000) return false;
  if (id === "ember") return number % 2 === 0;
  if (id === "frost") return number % 10 === 5;
  if (id === "golem") return /(\d)\1/.test(String(number));
  if (id === "newyear") return number >= 750000;
  return false;
}
