export const WINTER_GAME_ROUNDS = 5;

export function winterGameRound(id, round) {
  if (!Number.isInteger(round) || round < 0 || round >= WINTER_GAME_ROUNDS)
    return null;
  const n = round + 1;
  let game;
  switch (id) {
    case "ember": {
      const prices = [n + 3, n + 6, n + 1];
      game = {
        title: "Lantern market",
        prompt: "Choose the least expensive stall.",
        options: prices.map(
          (price, i) => `${["Ribbon", "Candle", "Bell"][i]} · ${price} coins`,
        ),
        answer: 2,
      };
      break;
    }
    case "frost": {
      const amount = n + 1;
      game = {
        title: "Ice exchange",
        prompt: `A coin costs 10,000 EP. How much for ${amount} coins?`,
        options: [
          `${amount * 10000} EP`,
          `${(amount + 1) * 10000} EP`,
          `${amount * 1000} EP`,
        ],
        answer: 0,
      };
      break;
    }
    case "golem": {
      const first = n * 2;
      game = {
        title: "Gift workshop",
        prompt: `Complete the ribbon pattern: ${first}, ${first + 2}, ${first + 4}, ?`,
        options: [String(first + 5), String(first + 6), String(first + 8)],
        answer: 1,
      };
      break;
    }
    case "newyear": {
      const start = n + 5;
      game = {
        title: "Midnight countdown",
        prompt: `The clock shows ${start}. What comes after counting down three?`,
        options: [String(start - 2), String(start - 4), String(start - 3)],
        answer: 2,
      };
      break;
    }
    default:
      return null;
  }
  const shift = round % game.options.length;
  return {
    ...game,
    options: game.options.map(
      (_, i) => game.options[(i + shift) % game.options.length],
    ),
    answer: (game.answer - shift + game.options.length) % game.options.length,
  };
}

export function winterChapterReady(record, week) {
  if (!week) return false;
  const entry = record?.golems?.[week.id];
  return (
    week.metric !== "damage" && (entry?.gameRounds ?? 0) >= WINTER_GAME_ROUNDS
  );
}
