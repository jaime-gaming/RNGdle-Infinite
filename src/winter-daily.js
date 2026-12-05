// Three short RNGmas tasks, chosen by the UTC day and refreshed every
// midnight. They are the light daily layer of the event: one short roll goal,
// one pattern goal and one curiosity goal, each claimable once.
export const WINTER_DAILY_COUNT = 3;

const metric = (value, number) => {
  if (!Number.isInteger(number) || number < 0 || number > 1000000) return false;
  const text = String(number);
  switch (value) {
    case "rolls":
      return true;
    case "even":
      return number % 2 === 0;
    case "high":
      return number >= 500000;
    case "seven":
      return text.includes("7");
    case "zero":
      return text.includes("0");
    case "pairs":
      return /(\d)\1/.test(text);
    case "thirds":
      return number % 3 === 0;
    default:
      return false;
  }
};

export const WINTER_DAILY_POOL = [
  {
    id: "daily-rolls",
    title: "Warm up by the fire",
    detail: "Settle 10 main online rolls. Auto-Roll counts.",
    metric: "rolls",
    goal: 10,
    ep: 12000,
    coins: 1,
  },
  {
    id: "daily-even",
    title: "Even the lanterns",
    detail: "Settle 4 even-numbered main online rolls.",
    metric: "even",
    goal: 4,
    ep: 10000,
    coins: 1,
  },
  {
    id: "daily-high",
    title: "Climb the north hill",
    detail: "Settle 2 main online rolls of 500,000 or more.",
    metric: "high",
    goal: 2,
    ep: 18000,
    coins: 2,
  },
  {
    id: "daily-seven",
    title: "Count the lucky sevens",
    detail: "Settle 2 main online rolls containing a 7.",
    metric: "seven",
    goal: 2,
    ep: 12000,
    coins: 1,
  },
  {
    id: "daily-zero",
    title: "Spot the snowflakes",
    detail: "Settle 3 main online rolls containing a 0.",
    metric: "zero",
    goal: 3,
    ep: 12000,
    coins: 1,
  },
  {
    id: "daily-pairs",
    title: "Wrap a matching ribbon",
    detail: "Settle 2 main online rolls with two equal adjacent digits.",
    metric: "pairs",
    goal: 2,
    ep: 18000,
    coins: 2,
  },
  {
    id: "daily-thirds",
    title: "Keep the bells in time",
    detail: "Settle 4 main online rolls divisible by three.",
    metric: "thirds",
    goal: 4,
    ep: 10000,
    coins: 1,
  },
  {
    id: "daily-digits",
    title: "Stamp the postcard",
    detail: "Collect 5 different final digits in one day.",
    metric: "digits",
    goal: 5,
    ep: 20000,
    coins: 2,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 11, 1);
const END = Date.UTC(2027, 0, 2);

export function winterDayKey(at = Date.now()) {
  const time = Number.isFinite(at) ? at : Date.now();
  if (time < START || time >= END) return "";
  return new Date(Math.floor(time / DAY_MS) * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

// Midnight UTC that closes the current daily set.
export function winterDailyResetAt(at = Date.now()) {
  const time = Number.isFinite(at) ? at : Date.now();
  return Math.floor(time / DAY_MS) * DAY_MS + DAY_MS;
}

export function winterDayIndex(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key ?? ""));
  if (!match) return -1;
  const at = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const index = Math.round((at - START) / DAY_MS);
  return index >= 0 && index < Math.round((END - START) / DAY_MS) ? index : -1;
}

function rotate(offset) {
  return Array.from(
    { length: WINTER_DAILY_COUNT },
    (_, step) => WINTER_DAILY_POOL[(offset + step) % WINTER_DAILY_POOL.length],
  );
}

const offsetFor = (index) =>
  (index * 3 + Math.floor(index / 7) * 5) % WINTER_DAILY_POOL.length;

const rotationKey = (index) =>
  rotate(offsetFor(index))
    .map((task) => task.id)
    .sort()
    .join("|");

// The pool rotates one place per day and three places per week, so the two
// halves of the season do not repeat the same trio on the same weekday. If a
// day would repeat the previous day's trio, it is nudged one place so the
// board always visibly changes at midnight UTC.
export function winterDailyTasks(at = Date.now()) {
  const index = winterDayIndex(winterDayKey(at));
  if (index < 0) return [];
  const previous = index > 0 ? rotationKey(index - 1) : "";
  for (let attempt = 0; attempt < WINTER_DAILY_POOL.length; attempt++) {
    const offset = (offsetFor(index) + attempt) % WINTER_DAILY_POOL.length;
    const tasks = rotate(offset);
    if (
      !previous ||
      tasks
        .map((task) => task.id)
        .sort()
        .join("|") !== previous
    )
      return tasks;
  }
  return rotate(offsetFor(index));
}

export function winterDailyHit(task, number) {
  if (!task) return false;
  if (task.metric === "digits") return false;
  return metric(task.metric, number);
}

export function emptyWinterDaily(key = "") {
  return { day: key, counts: {}, digits: [], claimed: [] };
}

// A daily record only counts on the day it was written. A stored record from
// another day is reset here instead of being trusted, so a hand-edited save
// cannot carry yesterday's progress into today's claims.
export function winterDailyForDay(value, at = Date.now()) {
  const key = winterDayKey(at);
  if (!key) return emptyWinterDaily("");
  const stored =
    value && typeof value === "object" && !Array.isArray(value) ? value : {};
  if (stored.day !== key) return emptyWinterDaily(key);
  return parseWinterDaily(stored, at);
}

const count = (value) =>
  Number.isSafeInteger(value) && value >= 0 ? value : 0;

export function parseWinterDaily(value, at = Date.now()) {
  const key = winterDayKey(at);
  const stored =
    value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const day = typeof stored.day === "string" ? stored.day : "";
  if (!key || winterDayIndex(day) !== winterDayIndex(key))
    return emptyWinterDaily(key);
  const tasks = winterDailyTasks(at);
  const ids = new Set(tasks.map((task) => task.id));
  const counts = {};
  if (stored.counts && typeof stored.counts === "object")
    for (const [id, amount] of Object.entries(stored.counts))
      if (ids.has(id) || WINTER_DAILY_POOL.some((task) => task.id === id))
        counts[id] = Math.min(5000, count(amount));
  const digits = Array.isArray(stored.digits)
    ? [
        ...new Set(
          stored.digits.filter((n) => Number.isInteger(n) && n >= 0 && n <= 9),
        ),
      ].sort((a, b) => a - b)
    : [];
  return {
    day,
    counts,
    digits,
    claimed: Array.isArray(stored.claimed)
      ? [...new Set(stored.claimed.filter((id) => ids.has(id)))]
      : [],
  };
}

export function recordWinterDaily(daily, at, number) {
  const key = winterDayKey(at);
  if (!key) return daily;
  const base =
    daily?.day === key ? daily : { ...emptyWinterDaily(key), counts: {} };
  const tasks = winterDailyTasks(at);
  const counts = { ...base.counts };
  let digits = base.digits;
  for (const task of tasks) {
    if (task.metric === "digits") {
      const next = [...new Set([...digits, number % 10])];
      digits = next.length === digits.length ? digits : next;
      counts[task.id] = Math.min(task.goal, digits.length);
      continue;
    }
    if (!winterDailyHit(task, number)) continue;
    counts[task.id] = Math.min(task.goal, (counts[task.id] ?? 0) + 1);
  }
  return { ...base, counts, digits };
}

export function winterDailyProgress(daily, task) {
  if (!daily || !task) return 0;
  if (task.metric === "digits") return daily.digits?.length ?? 0;
  return Math.min(task.goal, count(daily.counts?.[task.id]));
}

export function winterDailyReady(daily, at = Date.now()) {
  const tasks = winterDailyTasks(at);
  const claimed = new Set(daily?.claimed ?? []);
  return tasks.filter(
    (task) =>
      !claimed.has(task.id) && winterDailyProgress(daily, task) >= task.goal,
  ).length;
}
