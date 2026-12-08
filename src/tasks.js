export const TASK_CADENCES = ["daily", "weekly"];

export const TASK_METRICS = [
  "rolls",
  "uncommon",
  "rare",
  "epic",
  "mythic",
  "multi",
  "discovered",
  "banked",
  "skills",
  "pets",
  "peakEP",
  "peakBadges",
  "anomaly",
  "trash",
  "high",
  "low",
  "low1k",
  "badges",
  "even",
  "odd",
  "lucky7",
  "doubles",
  "round",
  "midpoint",
  "chests",
];

export const HIGH_ROLL_MIN = 900000;
export const LOW_ROLL_MAX = 10000;
export const MIDPOINT_ROLL_MIN = 400000;
export const MIDPOINT_ROLL_MAX = 600000;
export const PEAK_METRICS = ["peakEP", "peakBadges"];

export const UNCOMMON_OR_BETTER = [
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
];
export const RARE_OR_BETTER = ["rare", "epic", "anomaly", "mythic", "godly"];
export const EPIC_OR_BETTER = ["epic", "anomaly", "mythic", "godly"];
export const MYTHIC_OR_BETTER = ["mythic", "godly"];

export function numberHasDoubleDigit(number) {
  const digits = String(Math.abs(Math.trunc(Number(number) || 0)));
  for (let i = 1; i < digits.length; i += 1) {
    if (digits[i] === digits[i - 1]) return true;
  }
  return false;
}

export function numberHasDigitSeven(number) {
  return String(Math.abs(Math.trunc(Number(number) || 0))).includes("7");
}

export const ACTIVE_PER_PERIOD = { daily: 3, weekly: 4 };

export const SKIP_INTERVAL_MS = 18 * 60 * 60 * 1000;
export const SKIP_WINDOW_MS = 4 * 24 * 60 * 60 * 1000;
export const SKIP_WINDOW_LIMIT = 3;
export const SKIP_HOLD_LIMIT = 4;
export const SKIP_USE_COOLDOWN_MS = 15 * 60 * 1000;

export const LIST_BONUS = { daily: 125000, weekly: 650000 };

export const TASKS = [
  {
    id: "daily-rolls",
    cadence: "daily",
    title: "Roll 10 numbers",
    detail: "Online rolls count, whatever they score.",
    metric: "rolls",
    goal: 10,
    reward: 25000,
  },
  {
    id: "daily-rare",
    cadence: "daily",
    title: "Roll a Rare or better",
    detail: "Rare, Epic, Anomaly, Mythic or Godly. About one roll in four.",
    metric: "rare",
    goal: 1,
    reward: 30000,
  },
  {
    id: "daily-epic",
    cadence: "daily",
    title: "Roll an Epic or better",
    detail: "Epic, Anomaly, Mythic or Godly. About one roll in ten.",
    metric: "epic",
    goal: 1,
    reward: 55000,
  },
  {
    id: "daily-mythic",
    cadence: "daily",
    title: "Roll a Mythic or Godly",
    detail: "The top two tiers. About one roll in a hundred.",
    metric: "mythic",
    goal: 1,
    reward: 190000,
  },
  {
    id: "daily-discover",
    cadence: "daily",
    title: "Discover 3 new badges",
    detail: "Badges you have not found yet in this cycle.",
    metric: "discovered",
    goal: 3,
    reward: 25000,
  },
  {
    id: "daily-badges",
    cadence: "daily",
    title: "Earn 22 badges on one roll",
    detail: "Every badge the number carries counts, found before or not.",
    metric: "peakBadges",
    goal: 22,
    reward: 80000,
  },
  {
    id: "daily-bank",
    cadence: "daily",
    title: "Bank 50,000 EP from rolls",
    detail: "Everything rolls pay into your wallet, bonuses included.",
    metric: "banked",
    goal: 50000,
    reward: 30000,
  },
  {
    id: "daily-bank-big",
    cadence: "daily",
    title: "Bank 250,000 EP from rolls",
    detail: "The same wallet count, at a bigger pace.",
    metric: "banked",
    goal: 250000,
    reward: 70000,
  },
  {
    id: "daily-peak",
    cadence: "daily",
    title: "Land a roll worth 200,000 EP",
    detail: "The number's own EP, before any bonus. About one roll in 120.",
    metric: "peakEP",
    goal: 200000,
    reward: 115000,
  },
  {
    id: "daily-multi",
    cadence: "daily",
    title: "Land a multi-number roll",
    detail: "A draw skill keeps two or more numbers on the same roll.",
    metric: "multi",
    goal: 1,
    reward: 55000,
  },
  {
    id: "daily-skill",
    cadence: "daily",
    title: "Fire a skill once",
    detail: "Any skill that fires on a roll counts, once per roll.",
    metric: "skills",
    goal: 1,
    reward: 25000,
  },
  {
    id: "daily-pet",
    cadence: "daily",
    title: "Find a companion",
    detail: "Companions turn up on about one roll in 250.",
    metric: "pets",
    goal: 1,
    reward: 200000,
  },
  {
    id: "daily-rolls-20",
    cadence: "daily",
    title: "Roll 20 numbers",
    detail: "Online rolls count, whatever they score.",
    metric: "rolls",
    goal: 20,
    reward: 40000,
  },
  {
    id: "daily-rare-2",
    cadence: "daily",
    title: "Roll 2 Rare or better",
    detail: "Rare, Epic, Anomaly, Mythic or Godly.",
    metric: "rare",
    goal: 2,
    reward: 50000,
  },
  {
    id: "daily-epic-2",
    cadence: "daily",
    title: "Roll 2 Epic or better",
    detail: "Epic, Anomaly, Mythic or Godly.",
    metric: "epic",
    goal: 2,
    reward: 100000,
  },
  {
    id: "daily-discover-5",
    cadence: "daily",
    title: "Discover 5 new badges",
    detail: "Badges you have not found yet in this cycle.",
    metric: "discovered",
    goal: 5,
    reward: 50000,
  },
  {
    id: "daily-bank-100k",
    cadence: "daily",
    title: "Bank 100,000 EP from rolls",
    detail: "Everything rolls pay into your wallet, bonuses included.",
    metric: "banked",
    goal: 100000,
    reward: 30000,
  },
  {
    id: "daily-multi-2",
    cadence: "daily",
    title: "Land 2 multi-number rolls",
    detail: "Each roll counts once, however many numbers it pays.",
    metric: "multi",
    goal: 2,
    reward: 75000,
  },
  {
    id: "daily-skills-3",
    cadence: "daily",
    title: "Fire a skill on 3 rolls",
    detail: "Each roll counts once, however many skills fire on it.",
    metric: "skills",
    goal: 3,
    reward: 40000,
  },
  {
    id: "daily-anomaly",
    cadence: "daily",
    title: "Roll an Anomaly",
    detail: "The orange tier, between Epic and Mythic.",
    metric: "anomaly",
    goal: 1,
    reward: 60000,
  },
  {
    id: "daily-trash-5",
    cadence: "daily",

    title: "Roll a Trash number",
    detail: "Bad luck pays too. Only the lowest tier counts.",
    metric: "trash",
    goal: 1,
    reward: 40000,
  },
  {
    id: "daily-high-3",
    cadence: "daily",
    title: "Roll 3 numbers of 900,000 or more",
    detail: "About one roll in ten lands this high.",
    metric: "high",
    goal: 3,
    reward: 35000,
  },
  {
    id: "daily-low",
    cadence: "daily",
    title: "Roll a number of 10,000 or less",
    detail: "About one roll in a hundred lands this low.",
    metric: "low",
    goal: 1,
    reward: 90000,
  },
  {
    id: "daily-badges-60",
    cadence: "daily",
    title: "Collect 60 badges across rolls",
    detail: "Every badge on every roll adds up, found before or not.",
    metric: "badges",
    goal: 60,
    reward: 30000,
  },
  {
    id: "daily-high-10",
    cadence: "daily",
    title: "Roll 10 numbers of 900,000 or more",
    detail: "Volume at the top of the range.",
    metric: "high",
    goal: 10,
    reward: 85000,
  },
  {
    id: "daily-uncommon-5",
    cadence: "daily",
    title: "Roll 5 Uncommon or better",
    detail: "Any tier from Uncommon up to Godly.",
    metric: "uncommon",
    goal: 5,
    reward: 25000,
  },
  {
    id: "daily-even-8",
    cadence: "daily",
    title: "Roll 8 even numbers",
    detail: "Numbers ending in 0, 2, 4, 6 or 8.",
    metric: "even",
    goal: 8,
    reward: 25000,
  },
  {
    id: "daily-odd-8",
    cadence: "daily",
    title: "Roll 8 odd numbers",
    detail: "Numbers ending in 1, 3, 5, 7 or 9.",
    metric: "odd",
    goal: 8,
    reward: 25000,
  },
  {
    id: "daily-lucky7-6",
    cadence: "daily",
    title: "Roll 6 numbers containing a 7",
    detail: "Any position counts: 7, 704,120, or 19,274.",
    metric: "lucky7",
    goal: 6,
    reward: 30000,
  },
  {
    id: "daily-lucky7-15",
    cadence: "daily",
    title: "Roll 15 numbers containing a 7",
    detail: "Nearly half of six-digit rolls carry at least one 7.",
    metric: "lucky7",
    goal: 15,
    reward: 65000,
  },
  {
    id: "daily-doubles-5",
    cadence: "daily",
    title: "Roll 5 numbers with double digits",
    detail: "Two matching digits side by side, such as 44 or 99.",
    metric: "doubles",
    goal: 5,
    reward: 35000,
  },
  {
    id: "daily-doubles-12",
    cadence: "daily",
    title: "Roll 12 numbers with double digits",
    detail: "Paired digits anywhere inside the rolled number.",
    metric: "doubles",
    goal: 12,
    reward: 70000,
  },
  {
    id: "daily-round-2",
    cadence: "daily",
    title: "Roll 2 numbers ending in 0",
    detail: "Clean multiples of 10. About one roll in ten.",
    metric: "round",
    goal: 2,
    reward: 40000,
  },
  {
    id: "daily-midpoint-4",
    cadence: "daily",
    title: "Roll 4 numbers between 400k and 600k",
    detail: "Steady hits right down the middle of the range.",
    metric: "midpoint",
    goal: 4,
    reward: 35000,
  },
  {
    id: "daily-chest-1",
    cadence: "daily",
    title: "Open a chest",
    detail: "Any Shop or seasonal Battle Pass chest counts.",
    metric: "chests",
    goal: 1,
    reward: 55000,
  },
  {
    id: "daily-chest-2",
    cadence: "daily",
    title: "Open 2 chests",
    detail: "Buy with EP or open free drops and Battle Pass chests.",
    metric: "chests",
    goal: 2,
    reward: 95000,
  },

  {
    id: "weekly-rolls",
    cadence: "weekly",
    title: "Roll 100 numbers",
    detail: "Online rolls count from Monday to Monday.",
    metric: "rolls",
    goal: 100,
    reward: 240000,
  },
  {
    id: "weekly-rare",
    cadence: "weekly",
    title: "Roll 5 Rare or better",
    detail: "Rare, Epic, Anomaly, Mythic or Godly, from Monday to Monday.",
    metric: "rare",
    goal: 5,
    reward: 200000,
  },
  {
    id: "weekly-epic",
    cadence: "weekly",
    title: "Roll 2 Epic or better",
    detail: "The rarer tiers only: Epic, Anomaly, Mythic or Godly.",
    metric: "epic",
    goal: 2,
    reward: 320000,
  },
  {
    id: "weekly-mythic",
    cadence: "weekly",
    title: "Roll 4 Mythic or Godly",
    detail: "The top two tiers, from Monday to Monday. A long shot.",
    metric: "mythic",
    goal: 4,
    reward: 850000,
  },
  {
    id: "weekly-discover",
    cadence: "weekly",
    title: "Discover 15 new badges",
    detail: "Badges you have not found yet in this cycle.",
    metric: "discovered",
    goal: 15,
    reward: 200000,
  },
  {
    id: "weekly-bank",
    cadence: "weekly",
    title: "Bank 1,000,000 EP from rolls",
    detail: "Everything rolls pay into your wallet, bonuses included.",
    metric: "banked",
    goal: 1000000,
    reward: 200000,
  },
  {
    id: "weekly-bank-big",
    cadence: "weekly",
    title: "Bank 5,000,000 EP from rolls",
    detail: "The long haul: five million banked from Monday to Monday.",
    metric: "banked",
    goal: 5000000,
    reward: 600000,
  },
  {
    id: "weekly-peak",
    cadence: "weekly",
    title: "Land a roll worth 500,000 EP",
    detail: "The number's own EP. About one roll in 500.",
    metric: "peakEP",
    goal: 500000,
    reward: 500000,
  },
  {
    id: "weekly-multi",
    cadence: "weekly",
    title: "Land 3 multi-number rolls",
    detail: "Each roll counts once, however many numbers it pays.",
    metric: "multi",
    goal: 3,
    reward: 250000,
  },
  {
    id: "weekly-skills",
    cadence: "weekly",
    title: "Fire a skill on 10 rolls",
    detail: "Each roll counts once, however many skills fire on it.",
    metric: "skills",
    goal: 10,
    reward: 300000,
  },
  {
    id: "weekly-pets",
    cadence: "weekly",
    title: "Find 2 companions",
    detail: "Companions turn up on about one roll in 250.",
    metric: "pets",
    goal: 2,
    reward: 500000,
  },
  {
    id: "weekly-badges",
    cadence: "weekly",
    title: "Earn 25 badges on one roll",
    detail: "The biggest numbers carry the most badges.",
    metric: "peakBadges",
    goal: 25,
    reward: 600000,
  },
  {
    id: "weekly-rolls-250",
    cadence: "weekly",
    title: "Roll 250 numbers",
    detail: "Online rolls count from Monday to Monday.",
    metric: "rolls",
    goal: 250,
    reward: 500000,
  },
  {
    id: "weekly-rare-10",
    cadence: "weekly",
    title: "Roll 10 Rare or better",
    detail: "Rare, Epic, Anomaly, Mythic or Godly, from Monday to Monday.",
    metric: "rare",
    goal: 10,
    reward: 300000,
  },
  {
    id: "weekly-epic-5",
    cadence: "weekly",
    title: "Roll 5 Epic or better",
    detail: "The rarer tiers only: Epic, Anomaly, Mythic or Godly.",
    metric: "epic",
    goal: 5,
    reward: 600000,
  },
  {
    id: "weekly-discover-30",
    cadence: "weekly",
    title: "Discover 30 new badges",
    detail: "Badges you have not found yet in this cycle.",
    metric: "discovered",
    goal: 30,
    reward: 400000,
  },
  {
    id: "weekly-bank-2500k",
    cadence: "weekly",
    title: "Bank 2,500,000 EP from rolls",
    detail: "Everything rolls pay into your wallet, bonuses included.",
    metric: "banked",
    goal: 2500000,
    reward: 350000,
  },
  {
    id: "weekly-multi-5",
    cadence: "weekly",
    title: "Land 5 multi-number rolls",
    detail: "Each roll counts once, however many numbers it pays.",
    metric: "multi",
    goal: 5,
    reward: 400000,
  },
  {
    id: "weekly-skills-25",
    cadence: "weekly",
    title: "Fire a skill on 25 rolls",
    detail: "Each roll counts once, however many skills fire on it.",
    metric: "skills",
    goal: 25,
    reward: 700000,
  },
  {
    id: "weekly-pets-3",
    cadence: "weekly",
    title: "Find 2 companions",
    detail: "Companions turn up on about one roll in 250.",
    metric: "pets",
    goal: 2,
    reward: 850000,
  },
  {
    id: "weekly-mythic-20",
    cadence: "weekly",
    title: "Roll 10 Mythic or Godly",
    detail: "The top two tiers, from Monday to Monday.",
    metric: "mythic",
    goal: 10,
    reward: 1250000,
  },
  {
    id: "weekly-anomaly-5",
    cadence: "weekly",
    title: "Roll 5 Anomalies",
    detail: "The orange tier only, from Monday to Monday.",
    metric: "anomaly",
    goal: 5,
    reward: 500000,
  },
  {
    id: "weekly-trash-40",
    cadence: "weekly",
    title: "Roll 6 Trash numbers",
    detail: "A week of bad luck, fairly rewarded.",
    metric: "trash",
    goal: 6,
    reward: 420000,
  },
  {
    id: "weekly-high-40",
    cadence: "weekly",
    title: "Roll 40 numbers of 900,000 or more",
    detail: "About one roll in ten lands this high.",
    metric: "high",
    goal: 40,
    reward: 440000,
  },
  {
    id: "weekly-low-5",
    cadence: "weekly",
    title: "Roll 5 numbers of 10,000 or less",
    detail: "About one roll in a hundred lands this low.",
    metric: "low",
    goal: 5,
    reward: 600000,
  },
  {
    id: "weekly-badges-600",
    cadence: "weekly",
    title: "Collect 600 badges across rolls",
    detail: "Every badge on every roll adds up, found before or not.",
    metric: "badges",
    goal: 600,
    reward: 480000,
  },
  {
    id: "weekly-low-1000",
    cadence: "weekly",
    title: "Roll a number of 1,000 or less",
    detail: "About one roll in a thousand. Lucky in reverse.",
    metric: "low1k",
    goal: 1,
    reward: 850000,
  },
  {
    id: "weekly-uncommon-80",
    cadence: "weekly",
    title: "Roll 80 Uncommon or better",
    detail: "Steady quality from Monday to Monday.",
    metric: "uncommon",
    goal: 80,
    reward: 340000,
  },
  {
    id: "weekly-even-75",
    cadence: "weekly",
    title: "Roll 75 even numbers",
    detail: "Numbers ending in 0, 2, 4, 6 or 8 across the week.",
    metric: "even",
    goal: 75,
    reward: 320000,
  },
  {
    id: "weekly-odd-75",
    cadence: "weekly",
    title: "Roll 75 odd numbers",
    detail: "Numbers ending in 1, 3, 5, 7 or 9 across the week.",
    metric: "odd",
    goal: 75,
    reward: 320000,
  },
  {
    id: "weekly-lucky7-60",
    cadence: "weekly",
    title: "Roll 60 numbers containing a 7",
    detail: "Any roll showing at least one 7 anywhere in its digits.",
    metric: "lucky7",
    goal: 60,
    reward: 360000,
  },
  {
    id: "weekly-lucky7-120",
    cadence: "weekly",
    title: "Roll 120 numbers containing a 7",
    detail: "A full week of lucky-seven hunts.",
    metric: "lucky7",
    goal: 120,
    reward: 620000,
  },
  {
    id: "weekly-doubles-50",
    cadence: "weekly",
    title: "Roll 50 numbers with double digits",
    detail: "Two matching digits side by side anywhere in the roll.",
    metric: "doubles",
    goal: 50,
    reward: 380000,
  },
  {
    id: "weekly-doubles-110",
    cadence: "weekly",
    title: "Roll 110 numbers with double digits",
    detail: "Paired digits across a busy week of rolling.",
    metric: "doubles",
    goal: 110,
    reward: 680000,
  },
  {
    id: "weekly-round-18",
    cadence: "weekly",
    title: "Roll 18 numbers ending in 0",
    detail: "Clean multiples of 10 from Monday to Monday.",
    metric: "round",
    goal: 18,
    reward: 420000,
  },
  {
    id: "weekly-midpoint-35",
    cadence: "weekly",
    title: "Roll 35 numbers between 400k and 600k",
    detail: "About one roll in five lands in the center band.",
    metric: "midpoint",
    goal: 35,
    reward: 380000,
  },
  {
    id: "weekly-chests-5",
    cadence: "weekly",
    title: "Open 5 chests",
    detail: "Shop chests, free roll drops and Battle Pass chests all count.",
    metric: "chests",
    goal: 5,
    reward: 450000,
  },
  {
    id: "weekly-chests-12",
    cadence: "weekly",
    title: "Open 12 chests",
    detail: "Crack a full haul of Shop or seasonal chests this week.",
    metric: "chests",
    goal: 12,
    reward: 820000,
  },
];

const TASK_BY_ID = new Map(TASKS.map((task) => [task.id, task]));
export function taskById(id) {
  return TASK_BY_ID.get(id) ?? null;
}

export const CADENCE_NAME = { daily: "Daily", weekly: "Weekly" };

const PERIOD_RE = /^\d{4}-\d{2}-\d{2}$/;
const validAmount = (n) => Number.isSafeInteger(n) && n >= 0;
const addCapped = (total, amount) =>
  Math.min(Number.MAX_SAFE_INTEGER, (total ?? 0) + amount);
const isPoolId = (cadence, id) => TASK_BY_ID.get(id)?.cadence === cadence;
const isPeak = (metric) => PEAK_METRICS.includes(metric);

function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function dealt(cadence, period) {
  return TASKS.filter((task) => task.cadence === cadence)
    .map((task) => ({ id: task.id, rank: hash(`${period}|${task.id}`) }))
    .sort((a, b) => a.rank - b.rank || (a.id < b.id ? -1 : 1))
    .map((entry) => entry.id);
}

function zeroCounts() {
  return Object.fromEntries(TASK_METRICS.map((metric) => [metric, 0]));
}

function emptySlot() {
  return {
    period: "",
    counts: zeroCounts(),
    claimed: [],
    swaps: [],
    bonus: false,
  };
}

function emptySkip() {
  return { tokens: 0, bought: [] };
}

function skipPurchases(tasks) {
  const bought = tasks?.skip?.bought;
  if (!Array.isArray(bought)) return [];
  return bought
    .filter((at) => validAmount(at))
    .sort((a, b) => a - b)
    .slice(-SKIP_WINDOW_LIMIT);
}

export function emptyTasks() {
  return {
    daily: emptySlot(),
    weekly: emptySlot(),
    skip: emptySkip(),
  };
}

function periodStart(cadence, at) {
  const date = new Date(at);
  let day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  if (cadence === "weekly") {
    const sinceMonday = (new Date(day).getUTCDay() + 6) % 7;
    day -= sinceMonday * DAY_MS;
  }
  return day;
}
const DAY_MS = 24 * 60 * 60 * 1000;

export function periodKey(cadence, at) {
  return new Date(periodStart(cadence, at)).toISOString().slice(0, 10);
}

export function nextReset(cadence, at) {
  return periodStart(cadence, at) + (cadence === "weekly" ? 7 : 1) * DAY_MS;
}

function currentSlot(tasks, cadence, at) {
  const period = periodKey(cadence, at);
  const stored = tasks?.[cadence];
  if (stored?.period === period)
    return {
      ...stored,
      swaps: stored.swaps ?? [],
      bonus: stored.bonus === true,
    };
  return { period, counts: zeroCounts(), claimed: [], swaps: [], bonus: false };
}

export function activeTaskIds(tasks, cadence, at) {
  const slot = currentSlot(tasks, cadence, at);
  const active = dealt(cadence, slot.period).slice(
    0,
    ACTIVE_PER_PERIOD[cadence],
  );
  for (const swap of slot.swaps) {
    const index = active.indexOf(swap.out);
    if (index !== -1) active[index] = swap.in;
  }
  return active;
}

export function activeTasks(tasks, cadence, at) {
  return activeTaskIds(tasks, cadence, at).map((id) => TASK_BY_ID.get(id));
}

function progressOf(slot, task) {
  const swap = slot.swaps.find((entry) => entry.in === task.id);
  if (isPeak(task.metric)) {
    if (swap && typeof swap.peak === "number") return swap.peak;
    return slot.counts[task.metric] ?? 0;
  }
  const total = slot.counts[task.metric] ?? 0;
  return Math.max(0, total - (swap?.base ?? 0));
}

export function taskProgress(tasks, task, at) {
  const slot = currentSlot(tasks, task.cadence, at);
  const count = progressOf(slot, task);
  const claimed = slot.claimed.includes(task.id);
  const complete = count >= task.goal;
  return {
    count,
    goal: task.goal,
    complete,
    claimed,
    state: claimed ? "claimed" : complete ? "claimable" : "open",
  };
}

export function claimableIds(tasks, cadence, at) {
  return activeTaskIds(tasks, cadence, at).filter(
    (id) => taskProgress(tasks, TASK_BY_ID.get(id), at).state === "claimable",
  );
}

export function listBonusState(tasks, cadence, at) {
  const slot = currentSlot(tasks, cadence, at);
  const list = activeTaskIds(tasks, cadence, at);
  const done = list.filter((id) => slot.claimed.includes(id)).length;
  const state = slot.bonus
    ? "claimed"
    : done === list.length
      ? "claimable"
      : "open";
  return {
    reward: LIST_BONUS[cadence],
    done,
    total: list.length,
    state,
  };
}

export function taskSummary(tasks, at) {
  try {
    if (!tasks || typeof tasks !== "object")
      return { ready: 0, claimed: 0, total: 0 };
    let ready = 0;
    let claimed = 0;
    let total = 0;
    for (const cadence of TASK_CADENCES) {
      for (const task of activeTasks(tasks, cadence, at)) {
        total++;
        const { state } = taskProgress(tasks, task, at);
        if (state === "claimable") ready++;
        if (state === "claimed") claimed++;
      }
      if (listBonusState(tasks, cadence, at).state === "claimable") ready++;
    }
    return { ready, claimed, total };
  } catch {
    return { ready: 0, claimed: 0, total: 0 };
  }
}

export function skipUseWaitMs(tasks, cadence, at) {
  const last = tasks?.skip?.lastUsed?.[cadence];
  if (!validAmount(last) || last <= 0) return 0;
  return Math.max(0, last + SKIP_USE_COOLDOWN_MS - at);
}

export function skipStatus(tasks, at) {
  const stored = tasks?.skip ?? emptySkip();
  const bought = skipPurchases(tasks);
  const recent = bought.filter((when) => when + SKIP_WINDOW_MS > at);
  const daily = bought.length ? bought.at(-1) + SKIP_INTERVAL_MS - at : 0;
  const windowed =
    recent.length >= SKIP_WINDOW_LIMIT ? recent[0] + SKIP_WINDOW_MS - at : 0;
  const waitMs = Math.max(0, daily, windowed);
  const waitReason = waitMs <= 0 ? "" : windowed > daily ? "window" : "daily";
  return {
    tokens: Math.min(SKIP_HOLD_LIMIT, stored.tokens ?? 0),
    limit: SKIP_HOLD_LIMIT,
    waitMs,
    waitReason,
    windowRemaining: Math.max(0, SKIP_WINDOW_LIMIT - recent.length),
    useWaitMs: {
      daily: skipUseWaitMs(tasks, "daily", at),
      weekly: skipUseWaitMs(tasks, "weekly", at),
    },
  };
}

export function boughtSkip(tasks, at) {
  const stored = tasks?.skip ?? emptySkip();
  return {
    ...stored,
    tokens: Math.min(SKIP_HOLD_LIMIT, (stored.tokens ?? 0) + 1),
    bought: [...skipPurchases(tasks), at].slice(-SKIP_WINDOW_LIMIT),
  };
}

export function grantSkipToken(tasks, count = 1) {
  const base = tasks ?? emptyTasks();
  const stored = base.skip ?? emptySkip();
  const current = Math.min(SKIP_HOLD_LIMIT, stored.tokens ?? 0);
  const granted = Math.max(0, Math.min(count, SKIP_HOLD_LIMIT - current));
  if (granted <= 0) return { tasks: base, granted: 0 };
  return {
    granted,
    tasks: {
      ...emptyTasks(),
      ...base,
      skip: { ...stored, tokens: current + granted },
    },
  };
}

export function waitText(ms) {
  const minutes = Math.max(0, Math.ceil(ms / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${rest}m`;
  return `${rest}m`;
}

export function recordTally(tasks, tally, at) {
  const next = {};
  for (const cadence of TASK_CADENCES) {
    const stored = tasks?.[cadence];
    const period = periodKey(cadence, at);
    if (stored?.period > period) {
      next[cadence] = stored;
      continue;
    }
    const slot = currentSlot(tasks, cadence, at);
    const counts = { ...slot.counts };
    for (const metric of TASK_METRICS) {
      const amount = tally[metric] ?? 0;
      counts[metric] = isPeak(metric)
        ? Math.max(counts[metric] ?? 0, amount)
        : addCapped(counts[metric], amount);
    }
    const swaps = slot.swaps.map((entry) => {
      if (typeof entry.peak !== "number") return entry;
      const incoming = TASK_BY_ID.get(entry.in);
      if (!incoming || !isPeak(incoming.metric)) return entry;
      const amount = tally[incoming.metric] ?? 0;
      const nextPeak = Math.max(entry.peak, amount);
      return nextPeak === entry.peak ? entry : { ...entry, peak: nextPeak };
    });
    next[cadence] = {
      period,
      counts,
      claimed: slot.claimed,
      swaps,
      bonus: slot.bonus,
    };
  }
  return {
    ...emptyTasks(),
    ...tasks,
    ...next,
  };
}

export function claimTask(tasks, task, at) {
  const slot = currentSlot(tasks, task.cadence, at);
  if (slot.claimed.includes(task.id))
    throw new Error("This task is already claimed for this reset.");
  if (!activeTaskIds(tasks, task.cadence, at).includes(task.id))
    throw new Error("This task is not on your list for this reset.");
  if (progressOf(slot, task) < task.goal)
    throw new Error("Finish this task before claiming it.");
  return {
    ...emptyTasks(),
    ...tasks,
    [task.cadence]: {
      ...slot,
      period: periodKey(task.cadence, at),
      claimed: [...slot.claimed, task.id],
    },
  };
}

export function claimListBonus(tasks, cadence, at) {
  const bonus = listBonusState(tasks, cadence, at);
  if (bonus.state === "claimed")
    throw new Error("This list bonus is already claimed for this reset.");
  if (bonus.state !== "claimable")
    throw new Error("Claim every task on the list first.");
  const slot = currentSlot(tasks, cadence, at);
  return {
    ...emptyTasks(),
    ...tasks,
    [cadence]: { ...slot, period: periodKey(cadence, at), bonus: true },
  };
}

export function nextSkipCandidates(tasks, cadence, at) {
  const slot = currentSlot(tasks, cadence, at);
  const active = activeTaskIds(tasks, cadence, at);
  const used = new Set(slot.swaps.map((swap) => swap.out));
  return dealt(cadence, slot.period).filter(
    (id) => !active.includes(id) && !used.has(id),
  );
}

export function canSkipCadence(tasks, cadence, at) {
  return nextSkipCandidates(tasks, cadence, at).length > 0;
}

export function skipTask(tasks, task, at) {
  const status = skipStatus(tasks, at);
  if (status.tokens < 1)
    throw new Error("You have no Task Skip. Buy one in the Shop.");
  const cadenceWait = skipUseWaitMs(tasks, task.cadence, at);
  if (cadenceWait > 0)
    throw new Error(
      `Wait ${waitText(cadenceWait)} before skipping another ${task.cadence} task.`,
    );
  const slot = currentSlot(tasks, task.cadence, at);
  const active = activeTaskIds(tasks, task.cadence, at);
  if (!active.includes(task.id))
    throw new Error("This task is not on your list for this reset.");
  if (slot.claimed.includes(task.id))
    throw new Error("A claimed task cannot be skipped.");
  if (progressOf(slot, task) >= task.goal)
    throw new Error("Claim a finished task instead of skipping it.");
  const candidates = nextSkipCandidates(tasks, task.cadence, at);
  const incoming =
    candidates.find((id) => TASK_BY_ID.get(id)?.metric !== task.metric) ??
    candidates[0];
  if (!incoming) throw new Error("No other task is left for this reset.");

  const incomingTask = TASK_BY_ID.get(incoming);
  const swapEntry = isPeak(incomingTask.metric)
    ? { out: task.id, in: incoming, base: 0, peak: 0 }
    : {
        out: task.id,
        in: incoming,
        base: slot.counts[incomingTask.metric] ?? 0,
      };
  const prevSkip = tasks?.skip ?? emptySkip();
  const nextLastUsed = {
    ...(prevSkip.lastUsed ?? {}),
    [task.cadence]: at,
  };
  return {
    ...emptyTasks(),
    ...tasks,
    [task.cadence]: {
      ...slot,
      swaps: [...slot.swaps, swapEntry],
    },
    skip: {
      ...prevSkip,
      tokens: status.tokens - 1,
      lastUsed: nextLastUsed,
    },
  };
}

function sanitizeSwaps(cadence, period, swaps) {
  const kept = [];
  const list = period
    ? dealt(cadence, period).slice(0, ACTIVE_PER_PERIOD[cadence])
    : [];
  for (const swap of swaps) {
    const peakOk = swap?.peak === undefined || validAmount(swap.peak);
    const readable =
      !!swap &&
      typeof swap === "object" &&
      !Array.isArray(swap) &&
      isPoolId(cadence, swap.out) &&
      isPoolId(cadence, swap.in) &&
      validAmount(swap.base) &&
      peakOk &&
      list.includes(swap.out) &&
      !list.includes(swap.in) &&
      !kept.some((entry) => entry.out === swap.in);
    if (!readable) continue;
    list[list.indexOf(swap.out)] = swap.in;
    kept.push({
      out: swap.out,
      in: swap.in,
      base: swap.base,
      ...(swap.peak !== undefined ? { peak: swap.peak } : {}),
    });
  }
  return kept;
}

export function parseTasks(value) {
  if (value == null) return { tasks: emptyTasks(), repaired: false };
  if (typeof value !== "object" || Array.isArray(value))
    return { tasks: emptyTasks(), repaired: true };
  let repaired = false;
  const tasks = {};
  for (const cadence of TASK_CADENCES) {
    const slot = value[cadence];
    if (slot === undefined) {
      tasks[cadence] = emptySlot();
      continue;
    }
    const readable =
      !!slot &&
      typeof slot === "object" &&
      !Array.isArray(slot) &&
      (slot.period === "" || PERIOD_RE.test(slot.period)) &&
      !!slot.counts &&
      typeof slot.counts === "object" &&
      Array.isArray(slot.claimed) &&
      (slot.swaps === undefined || Array.isArray(slot.swaps)) &&
      (slot.bonus === undefined || typeof slot.bonus === "boolean");
    if (!readable) {
      repaired = true;
      tasks[cadence] = emptySlot();
      continue;
    }
    const counts = {};
    for (const metric of TASK_METRICS) {
      const amount = slot.counts[metric];
      if (amount === undefined) counts[metric] = 0;
      else if (validAmount(amount)) counts[metric] = amount;
      else {
        counts[metric] = 0;
        repaired = true;
      }
    }
    const ids = TASKS.filter((task) => task.cadence === cadence).map(
      (task) => task.id,
    );
    const stored = slot.swaps ?? [];
    const swaps = sanitizeSwaps(cadence, slot.period, stored);
    if (swaps.length !== stored.length) repaired = true;
    tasks[cadence] = {
      period: slot.period,
      counts,
      claimed: [...new Set(slot.claimed.filter((id) => ids.includes(id)))],
      swaps,
      bonus: slot.bonus === true,
    };
  }
  let skip = emptySkip();
  if (value.skip !== undefined) {
    const stored = value.skip;

    const bought = Array.isArray(stored?.bought)
      ? stored.bought
      : stored?.boughtAt == null
        ? []
        : [stored.boughtAt];
    const rawLastUsed = stored?.lastUsed;
    const lastUsedReadable =
      rawLastUsed === undefined ||
      (!!rawLastUsed &&
        typeof rawLastUsed === "object" &&
        !Array.isArray(rawLastUsed) &&
        Object.entries(rawLastUsed).every(
          ([key, value]) =>
            TASK_CADENCES.includes(key) &&
            (value === undefined || validAmount(value)),
        ));
    const readable =
      !!stored &&
      typeof stored === "object" &&
      !Array.isArray(stored) &&
      validAmount(stored.tokens) &&
      stored.tokens <= SKIP_HOLD_LIMIT &&
      bought.every((at) => validAmount(at)) &&
      lastUsedReadable;
    if (readable) {
      const cleanedLastUsed = {};
      if (rawLastUsed) {
        for (const cadence of TASK_CADENCES) {
          if (validAmount(rawLastUsed[cadence]) && rawLastUsed[cadence] > 0)
            cleanedLastUsed[cadence] = rawLastUsed[cadence];
        }
      }
      skip = {
        tokens: stored.tokens,
        bought: [...bought].sort((a, b) => a - b).slice(-SKIP_WINDOW_LIMIT),
        ...(Object.keys(cleanedLastUsed).length
          ? { lastUsed: cleanedLastUsed }
          : {}),
      };
    } else repaired = true;
  }
  tasks.skip = skip;

  return { tasks, repaired };
}
