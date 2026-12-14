import {
  winterChapterReady,
  parseWinterGame,
  WINTER_GAME_ROUNDS,
  WINTER_ROLL_CHALLENGES,
  winterRollChallengeHit,
} from "./winter-games.js";
import { WINTER_COMPANION_SKINS } from "./winter-companions.js";
import {
  WINTER_EXCLUSIVES,
  WINTER_KEEPSAKES,
  emptyWinterFestival,
  parseWinterFestival,
  recordWinterFestival,
  winterFestivalCount,
  WINTER_SPECIAL_TASKS,
  WINTER_LIVE_EVENTS,
} from "./winter-festival.js";
import {
  winterDailyForDay,
  winterDailyProgress,
  winterDailyTasks,
} from "./winter-daily.js";
import { gameNow } from "./game-clock.js";

export const RNGMAS_ID = "rngmas-2026";

const DAY_MS = 24 * 60 * 60 * 1000;
export const RNGMAS_DAY_MS = DAY_MS;

export const RNGMAS_START = Date.UTC(2026, 11, 1, 0, 0, 0);
export const RNGMAS_END = Date.UTC(2027, 0, 2, 0, 0, 0);
// The shelf and its notice only appear once the event is close enough to talk
// about; earlier dates keep the shop hub free of seasonal tiles.
export const RNGMAS_ANNOUNCE_DAYS = 14;
export const RNGMAS_ANNOUNCE_AT = RNGMAS_START - RNGMAS_ANNOUNCE_DAYS * DAY_MS;

export const ADVENT_DAYS = 24;
export const RNGMAS_THEME_START = RNGMAS_START;

export function rngmasThemeActive(at = gameNow()) {
  return at >= RNGMAS_THEME_START && at < RNGMAS_END;
}

// The theme picker keeps Frostfall for players who finished the tree, even
// after the festival ends. Everyone else only sees it during the season.
export function frostfallAvailable(record, at = gameNow()) {
  return rngmasThemeActive(at) || record?.frostfallKeepsake === true;
}

export const GOLEM_SMASH_COST = 100000;
export const WINTER_CABIN_OPENS = Date.UTC(2026, 11, 25);
// The cabin pays in the game's own currencies, so each cache reads as a roll
// drop rather than a present: EP from the table, Snowcoins from the event, and
// one stored Surge charge.
export const WINTER_CABIN_GIFTS = [
  { id: "ep", name: "Golden roll", description: "100,000 EP on the table" },
  { id: "coins", name: "Snowcoin cache", description: "25 Snowcoins minted" },
  {
    id: "boost",
    name: "Surge charge",
    description: "1 Surge Capacitor charge stored",
  },
];
export const WINTER_CABIN_GIFT = {
  ep: 100000,
  coins: 25,
  boost: "boost-surge",
  charges: 1,
};

export const RNGMAS_FAMILY = {
  id: "rngmas",
  label: "RNGmas 2026",
  blurb: "Winter lights, advent doors and weekly activities.",
  font: '"Space Mono", monospace',
  tracking: "0.12em",
  casing: "uppercase",
  weight: 700,
  eventOnly: true,
};

export const RNGMAS_COSMETICS = [
  ...WINTER_EXCLUSIVES,
  {
    id: "rngmas-frost",
    kind: "aura",
    name: "Frostbound",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    golemReward: true,
    swatch: ["#082f49", "#a5f3fc"],
    icon: "frost",
    description:
      "The Snowcoin exchange's reward: deep ice with a bright frost rim. Kept forever, never sold.",
  },
  {
    id: "rngmas-ember",
    kind: "aura",
    name: "Emberlight",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    golemReward: true,
    swatch: ["#431407", "#fdba74"],
    icon: "ember",
    description:
      "The lantern odds desk's reward: coal black with a warm ember glow. Kept forever, never sold.",
  },
  {
    id: "rngmas-hollow",
    kind: "aura",
    name: "Hollow Frost",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    golemReward: true,
    swatch: ["#042f2e", "#5eead4"],
    icon: "hollow",
    description:
      "Golem Smash's reward: a cold teal shell around an empty centre. Kept forever, never sold.",
  },
  {
    id: "rngmas-golem",
    kind: "aura",
    name: "Golem Core",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    golemReward: true,
    swatch: ["#1c1410", "#fbbf24"],
    icon: "golem",
    description:
      "The Gift workshop's reward: dark stone with a golden core. Kept forever, never sold.",
  },
  {
    id: "rngmas-newyear",
    kind: "aura",
    name: "New Year Spark",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    golemReward: true,
    swatch: ["#1e1b4b", "#f0abfc"],
    icon: "spark",
    description:
      "Midnight countdown's reward: midnight blue with a violet spark. Kept forever, never sold.",
  },
  {
    id: "rngmas-gingerbread",
    kind: "aura",
    name: "Gingerbread",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    adventReward: true,
    swatch: ["#3b1d0f", "#fcd34d"],
    icon: "gingerbread",
    description:
      "The last advent door: baked brown with a icing-white rim. Kept forever, never sold.",
  },
  {
    id: "rngmas-star",
    kind: "aura",
    name: "RNGmas Star",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    adventReward: true,
    finaleReward: true,
    swatch: ["#3f1d0b", "#fef08a"],
    icon: "star",
    description:
      "The solstice roll: gold light with a red ribbon glow. Kept forever, never sold.",
  },
];

export const ACTIVE_RNGMAS_AURAS = RNGMAS_COSMETICS.filter(
  (item) =>
    !WINTER_EXCLUSIVES.some((extra) => extra.id === item.id) ||
    item.id === "rngmas-midnight",
);
export const RNGMAS_REWARDS = [
  ...ACTIVE_RNGMAS_AURAS,
  ...WINTER_COMPANION_SKINS,
  ...WINTER_KEEPSAKES,
];
export const RNGMAS_COSMETICS_BY_ID = new Map(
  [...RNGMAS_COSMETICS, ...WINTER_COMPANION_SKINS, ...WINTER_KEEPSAKES].map(
    (item) => [item.id, item],
  ),
);

export const ADVENT_DOORS = [
  { day: 1, ep: 10000 },
  { day: 2, ep: 12500 },
  { day: 3, ep: 15000 },
  { day: 4, ep: 17500 },
  { day: 5, ep: 20000 },
  { day: 6, ep: 22500 },
  { day: 7, ep: 25000 },
  { day: 8, ep: 30000 },
  { day: 9, ep: 35000 },
  { day: 10, ep: 40000 },
  { day: 11, ep: 45000 },
  { day: 12, ep: 50000 },
  { day: 13, ep: 60000 },
  { day: 14, ep: 70000 },
  { day: 15, ep: 80000 },
  { day: 16, ep: 90000 },
  { day: 17, ep: 100000 },
  { day: 18, ep: 110000 },
  { day: 19, ep: 120000 },
  { day: 20, ep: 130000 },
  { day: 21, ep: 140000 },
  { day: 22, ep: 150000 },
  { day: 23, ep: 175000 },
  { day: 24, aura: "rngmas-gingerbread" },
];

export const ADVENT_FINALE = { day: 25, aura: "rngmas-star" };

// Every lit ornament adds to one season-long track, so the tree pays back more
// than its single door: three tiers, claimed once each, with a keepsake ticket
// at the end. Milestones are always re-derived from the saved doors, so a
// hand-edited save cannot invent one.
export const ORNAMENT_MILESTONES = [
  {
    id: "ornaments-6",
    at: 6,
    ep: 50000,
    coins: 10,
    name: "Six lights",
    blurb: "Half a week of ornaments: EP and Snowcoins.",
  },
  {
    id: "ornaments-12",
    at: 12,
    ep: 150000,
    coins: 20,
    boost: "boost-surge",
    charges: 2,
    name: "Twelve lights",
    blurb: "A warm streak: EP, Snowcoins and two Surge charges.",
  },
  {
    id: "ornaments-18",
    at: 18,
    ep: 300000,
    coins: 30,
    boost: "boost-overdrive",
    charges: 2,
    name: "Eighteen lights",
    blurb: "Almost a full tree: EP, Snowcoins and two Overdrive charges.",
  },
  {
    id: "ornaments-24",
    at: 24,
    ep: 500000,
    coins: 50,
    boost: "boost-overdrive",
    charges: 3,
    ticket: true,
    name: "The full tree",
    blurb:
      "Every door lit: EP, Snowcoins, three Overdrive charges and a Golden Ticket.",
  },
];

// The Golden Ticket is a keepsake, not a market offer: it is recorded on the
// full-tree milestone and shown in the collection forever.
export const GOLDEN_TICKET_ID = "rngmas-golden-ticket";

export function ornamentMilestoneFor(id) {
  return ORNAMENT_MILESTONES.find((entry) => entry.id === id) ?? null;
}

export function ornamentProgress(record) {
  const lit = record?.claimed?.length ?? 0;
  const claimed = new Set(record?.ornaments?.claimed ?? []);
  const next = ORNAMENT_MILESTONES.find((entry) => !claimed.has(entry.id));
  const collected = ORNAMENT_MILESTONES.filter((entry) =>
    claimed.has(entry.id),
  ).length;
  return {
    lit,
    claimed: [...claimed],
    collected,
    next,
    remaining: next ? Math.max(0, next.at - lit) : 0,
    complete: collected === ORNAMENT_MILESTONES.length,
    litComplete: lit >= 24,
  };
}

export const SNOWCOIN_CAP = 1000000;
export const SNOWCOIN_EXCHANGE_EP = 10000;
export const SNOWCOIN_EXCHANGE_CAP = 200;
export const WINTER_MARKET = [
  {
    id: "snow-spark",
    name: "Spark Injector",
    price: 10,
    boost: "boost-spark",
  },
  {
    id: "snow-surge",
    name: "Surge Capacitor",
    price: 15,
    boost: "boost-surge",
  },
  {
    id: "snow-overdrive",
    name: "Overdrive Cell",
    price: 20,
    boost: "boost-overdrive",
  },
  {
    id: "snow-surge-bundle",
    name: "Surge bundle",
    price: 40,
    legacyPrice: 60,
    boost: "boost-surge",
    charges: 3,
  },
  {
    id: "snow-overdrive-bundle",
    name: "Overdrive bundle",
    price: 55,
    legacyPrice: 90,
    boost: "boost-overdrive",
    charges: 3,
  },
  {
    id: "snow-velvet",
    retired: true,
    name: "Velvet Noel",
    price: 60,
    aura: "rngmas-velvet",
  },
  {
    id: "snow-aurora",
    retired: true,
    name: "Aurora Postcard",
    price: 100,
    aura: "rngmas-aurora",
  },
  {
    id: "snow-crown",
    retired: true,
    name: "Solstice Crown",
    price: 140,
    aura: "rngmas-crown",
  },
  {
    id: "snow-polar-axolotl",
    name: "Polar Axolotl",
    price: 100,
    cosmetic: "winter-polar-axolotl",
  },
];

export const ACTIVE_WINTER_MARKET = WINTER_MARKET.filter(
  (item) => !item.retired,
);

// New stalls accumulate through the season; an earlier offer never disappears.
export function winterMarketUnlockWeek(item) {
  const index = ACTIVE_WINTER_MARKET.findIndex((offer) => offer.id === item.id);
  return Math.min(5, Math.max(1, index));
}

export const RNGMAS_WEEKS = [
  {
    index: 1,
    id: "hollow",
    start: RNGMAS_START,
    end: Date.UTC(2026, 11, 8),
    name: "Golem Smash",
    blurb: "Prepare a strike, then roll normally. Your number is the damage.",
    metric: "damage",
    goal: 25000000,
    hp: 25000000,
    ep: 0,
    reward: "rngmas-hollow",
    boost: "boost-overdrive",
    charges: 2,
    coins: 50,
    accent: "#5eead4",
  },
  {
    index: 2,
    id: "ember",
    start: Date.UTC(2026, 11, 8),
    end: Date.UTC(2026, 11, 15),
    name: "Lantern odds market",
    blurb:
      "Trade even rolls at the lantern odds desk, or buy from three winter stalls. The market stays open until January 2.",
    metric: "purchases",
    goal: 3,
    hp: 1000000,
    ep: 0,
    reward: "rngmas-ember",
    boost: "boost-spark",
    charges: 2,
    coins: 15,
    accent: "#fb923c",
  },
  {
    index: 3,
    id: "frost",
    start: Date.UTC(2026, 11, 15),
    end: Date.UTC(2026, 11, 22),
    name: "Snowcoin conversion",
    blurb:
      "Stamp the ledger with rolls ending in 5, or exchange 100 Snowcoins. Conversion is one-way and capped at 200 coins.",
    metric: "exchanged",
    goal: 100,
    hp: 1000000,
    ep: 0,
    reward: "rngmas-frost",
    boost: "boost-surge",
    charges: 2,
    coins: 25,
    accent: "#7dd3fc",
  },
  {
    index: 4,
    id: "golem",
    start: Date.UTC(2026, 11, 22),
    end: Date.UTC(2026, 11, 29),
    name: "Gift roll table",
    blurb:
      "Find matching adjacent digits for gift ribbons, or finish 80 online rolls containing a 0.",
    metric: "contains0",
    goal: 80,
    hp: 1000000,
    ep: 150000,
    reward: "rngmas-golem",
    boost: "boost-surge",
    charges: 2,
    coins: 35,
    accent: "#fbbf24",
  },
  {
    index: 5,
    id: "newyear",
    start: Date.UTC(2026, 11, 29),
    end: RNGMAS_END,
    name: "Midnight countdown",
    blurb:
      "Light the countdown with high rolls, or finish 100 online rolls before the event closes.",
    metric: "rolls",
    goal: 100,
    hp: 1000000,
    ep: 200000,
    reward: "rngmas-newyear",
    boost: "boost-overdrive",
    charges: 3,
    coins: 50,
    accent: "#f0abfc",
  },
];

// One record per seasonal skin. `accent` feeds --season-accent, the same
// variable the pass theme uses, so a skin and its pass share a palette instead
// of each carrying its own hand-picked colours.
export const RNGMAS_TEMPORARY_THEMES = [
  {
    id: "rngmas-frost",
    label: "Frostfall",
    accent: "#7dd3fc",
    blurb: "Blue ice, white snow and winter light.",
  },
];

function rngmasNow(at) {
  return Number.isFinite(at) ? at : gameNow();
}

export function rngmasActive(at = gameNow()) {
  const now = rngmasNow(at);
  return now >= RNGMAS_START && now < RNGMAS_END;
}

export function rngmasWeekAt(at = gameNow()) {
  const now = rngmasNow(at);
  return (
    RNGMAS_WEEKS.find((week) => now >= week.start && now < week.end) ?? null
  );
}

export function rngmasWeekById(id) {
  return RNGMAS_WEEKS.find((week) => week.id === id) ?? null;
}

export function adventDoorAt(day, at = gameNow()) {
  const now = rngmasNow(at);
  const open = RNGMAS_START + (day - 1) * DAY_MS;
  const closes = open + DAY_MS;
  return {
    day,
    open,
    closes,
    openNow: now >= open && now < closes + 7 * DAY_MS,
    upcoming: now < open,
    missed: now >= closes + 7 * DAY_MS,
    recovery: now >= closes && now < closes + 7 * DAY_MS,
  };
}

export function adventFinaleAt(at = gameNow()) {
  const now = rngmasNow(at);
  const open = RNGMAS_START + ADVENT_DAYS * DAY_MS;
  return {
    day: ADVENT_FINALE.day,
    open,
    closes: open + DAY_MS,
    openNow: now >= open && now < open + 8 * DAY_MS,
    upcoming: now < open,
    missed: now >= open + 8 * DAY_MS,
    recovery: now >= open + DAY_MS && now < open + 8 * DAY_MS,
  };
}

export function rngmasStatus(at = gameNow()) {
  const now = rngmasNow(at);
  const active = now >= RNGMAS_START && now < RNGMAS_END;
  return {
    id: RNGMAS_ID,
    active,
    upcoming: now < RNGMAS_START,
    over: now >= RNGMAS_END,
    shown: now >= RNGMAS_ANNOUNCE_AT && now < RNGMAS_END,
    startsInMs: Math.max(0, RNGMAS_START - now),
    endsInMs: active ? Math.max(0, RNGMAS_END - now) : 0,
    start: RNGMAS_START,
    end: RNGMAS_END,
    now,
    week: rngmasWeekAt(now),
  };
}

export function rngmasDateLabel(timestamp, options = {}) {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
    ...options,
  });
}

export function rngmasRangeLabel() {
  return `${rngmasDateLabel(RNGMAS_START)} – ${rngmasDateLabel(RNGMAS_END, {
    year: "numeric",
  })}`;
}

export function golemStrikeFor(number) {
  if (!Number.isInteger(number) || number < 0 || number > 1000000)
    throw new Error("Invalid strike number");
  return {
    number,
    damage: number,
    multiplier: 1,
    tier: "common",
    label: "Number strike",
  };
}

export function winterRollTally(result) {
  const number = result.number;
  const digits = String(number);
  return {
    rolls: 1,
    even: number % 2 === 0 ? 1 : 0,
    ends5: number % 10 === 5 ? 1 : 0,
    contains0: digits.includes("0") ? 1 : 0,
  };
}

export function recordWinterRoll(record, result, at) {
  const week = rngmasWeekAt(at);
  if (!week) return record;
  record = recordWinterFestival(record, result, at);
  record = {
    ...record,
    snowcoins: Math.min(SNOWCOIN_CAP, (record.snowcoins ?? 0) + 1),
    snowcoinsEarned: Math.min(
      Number.MAX_SAFE_INTEGER,
      (record.snowcoinsEarned ?? 0) + 1,
    ),
  };
  const previous = record.golems[week.id];
  if (previous.defeated) return record;
  if (week.metric === "damage") {
    if (!previous.armed) return record;
    return {
      ...record,
      golems: {
        ...record.golems,
        [week.id]: {
          ...previous,
          armed:
            previous.damage + result.number < week.hp &&
            (previous.queued ?? 1) > 1,
          queued:
            previous.damage + result.number >= week.hp
              ? 0
              : Math.max(0, (previous.queued ?? 1) - 1),
          damage: Math.min(
            week.hp,
            previous.damage + golemStrikeFor(result.number).damage,
          ),
          strikes: previous.strikes + 1,
          lastNumber: result.number,
        },
      },
    };
  }
  const count = Math.min(
    week.goal,
    (previous.count ?? 0) + (winterRollTally(result)[week.metric] ?? 0),
  );
  return {
    ...record,
    golems: {
      ...record.golems,
      [week.id]: {
        ...previous,
        count,
        rollMarks: Math.min(
          WINTER_ROLL_CHALLENGES[week.id]?.goal ?? 0,
          (previous.rollMarks ?? 0) +
            (winterRollChallengeHit(week.id, result.number) ? 1 : 0),
        ),
        lastNumber: result.number,
      },
    },
  };
}

export function golemWeekForAction(action) {
  return rngmasWeekById(action?.golemId) ?? null;
}

export function emptyRngmas() {
  return {
    id: RNGMAS_ID,
    claimed: [],
    finale: false,
    cabinGift: false,
    cabinGifts: [],
    snowcoins: 0,
    festival: emptyWinterFestival(),
    ornaments: { claimed: [] },
    frostfallKeepsake: false,
    snowcoinsEarned: 0,
    snowcoinsExchanged: 0,
    marketPurchases: [],
    golems: Object.fromEntries(
      RNGMAS_WEEKS.map((week) => [
        week.id,
        {
          damage: 0,
          defeated: false,
          strikes: 0,
          count: 0,
          armed: false,
          queued: 0,
          gameRounds: 0,
          rollMarks: 0,
          gameTurns: 0,
          game: { phase: "idle", last: "" },
          lastNumber: null,
        },
      ]),
    ),
  };
}

const validCount = (value) => Number.isSafeInteger(value) && value >= 0;

export function parseRngmas(value, receipts = {}) {
  const owned = Array.isArray(receipts.owned) ? receipts.owned : [];
  const stored = !!value && typeof value === "object" && !Array.isArray(value);
  const claimed =
    stored && Array.isArray(value.claimed)
      ? [
          ...new Set(
            value.claimed.filter(
              (day) => Number.isInteger(day) && day >= 1 && day <= ADVENT_DAYS,
            ),
          ),
        ].sort((a, b) => a - b)
      : [];
  const finale =
    (stored && value.finale === true) ||
    owned.includes(RNGMAS_COSMETICS_BY_ID.get(ADVENT_FINALE.aura)?.id);
  const golems = {};
  const storedGolems =
    stored && value.golems && typeof value.golems === "object"
      ? value.golems
      : {};
  for (const week of RNGMAS_WEEKS) {
    const entry = storedGolems[week.id];
    const record =
      entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};
    const damage = validCount(record.damage)
      ? Math.min(record.damage, week.hp)
      : 0;
    const strikes = validCount(record.strikes) ? record.strikes : 0;
    golems[week.id] = {
      damage,
      strikes,
      count: validCount(record.count)
        ? Math.min(
            record.count,
            week.id === "ember" ? Math.max(12, week.goal) : week.goal,
          )
        : 0,
      armed:
        week.metric === "damage" &&
        record.armed === true &&
        record.defeated !== true,
      queued:
        week.metric === "damage" &&
        record.armed === true &&
        record.defeated !== true
          ? validCount(record.queued) && record.queued > 0
            ? Math.min(record.queued, 10)
            : 1
          : 0,
      gameRounds:
        week.metric !== "damage" && validCount(record.gameRounds)
          ? Math.min(
              WINTER_GAME_ROUNDS,
              record.gameRounds * ("gameTurns" in record ? 1 : 2),
            )
          : 0,
      rollMarks: Math.min(
        WINTER_ROLL_CHALLENGES[week.id]?.goal ?? 0,
        validCount(record.rollMarks)
          ? record.rollMarks
          : Math.floor(
              ((validCount(record.gameRounds)
                ? Math.min(
                    WINTER_GAME_ROUNDS,
                    record.gameRounds * ("gameTurns" in record ? 1 : 2),
                  )
                : 0) *
                (WINTER_ROLL_CHALLENGES[week.id]?.goal ?? 0)) /
                WINTER_GAME_ROUNDS,
            ),
      ),
      gameTurns: validCount(record.gameTurns) ? record.gameTurns : 0,
      game: parseWinterGame(week.id, record.game),
      lastNumber:
        validCount(record.lastNumber) && record.lastNumber <= 1000000
          ? record.lastNumber
          : null,
      defeated:
        record.defeated === true ||
        (!("count" in record) && !("armed" in record) && damage >= week.hp) ||
        owned.includes(week.reward),
    };
  }
  const snowcoinsEarned = validCount(value?.snowcoinsEarned)
    ? value.snowcoinsEarned
    : 0;
  const snowcoins = validCount(value?.snowcoins)
    ? Math.min(value.snowcoins, snowcoinsEarned, SNOWCOIN_CAP)
    : 0;
  const snowcoinsExchanged = validCount(value?.snowcoinsExchanged)
    ? Math.min(value.snowcoinsExchanged, SNOWCOIN_EXCHANGE_CAP)
    : 0;
  const marketPurchases = Array.isArray(value?.marketPurchases)
    ? [
        ...new Set(
          value.marketPurchases.filter((id) =>
            WINTER_MARKET.some((item) => item.id === id),
          ),
        ),
      ]
    : [];
  for (const item of WINTER_MARKET)
    if (
      item.aura &&
      owned.includes(item.aura) &&
      !marketPurchases.includes(item.id)
    )
      marketPurchases.push(item.id);
  const ornamentClaims = Array.isArray(value?.ornaments?.claimed)
    ? [
        ...new Set(
          value.ornaments.claimed.filter((id) =>
            ORNAMENT_MILESTONES.some((entry) => entry.id === id),
          ),
        ),
      ]
    : [];
  return {
    id: RNGMAS_ID,
    festival: {
      ...parseWinterFestival(value?.festival, owned),
      daily: winterDailyForDay(value?.festival?.daily),
    },
    claimed,
    ornaments: { claimed: ornamentClaims },
    // Lighting the whole tree keeps Frostfall in the theme picker after the
    // event closes. It is derived from the milestone receipt, or restored from
    // the stored flag for saves written by an earlier build.
    frostfallKeepsake:
      value?.frostfallKeepsake === true ||
      ornamentClaims.includes("ornaments-24"),
    finale,
    cabinGift:
      value?.cabinGift === true ||
      WINTER_CABIN_GIFTS.every(
        (gift) =>
          Array.isArray(value?.cabinGifts) &&
          value.cabinGifts.includes(gift.id),
      ),
    cabinGifts:
      value?.cabinGift === true
        ? WINTER_CABIN_GIFTS.map((gift) => gift.id)
        : WINTER_CABIN_GIFTS.filter(
            (gift) =>
              Array.isArray(value?.cabinGifts) &&
              value.cabinGifts.includes(gift.id),
          ).map((gift) => gift.id),
    golems,
    snowcoins,
    snowcoinsEarned,
    snowcoinsExchanged,
    marketPurchases,
  };
}

export function rngmasRewardIds(record) {
  const ids = [];
  for (const mission of [...WINTER_SPECIAL_TASKS, ...WINTER_LIVE_EVENTS]) {
    const claimed = mission.start
      ? record?.festival?.live?.[mission.id]?.claimed
      : record?.festival?.claimed?.includes(mission.id);
    const reward = record?.festival?.rewardClaims?.includes(mission.id)
      ? mission.reward
      : mission.legacyReward;
    if (claimed && reward) ids.push(reward);
  }
  for (const item of WINTER_MARKET)
    if (
      (item.aura || item.cosmetic) &&
      record?.marketPurchases?.includes(item.id)
    )
      ids.push(item.aura || item.cosmetic);
  for (const day of record?.claimed ?? []) {
    const door = ADVENT_DOORS.find((entry) => entry.day === day);
    if (door?.aura) ids.push(door.aura);
  }
  if (record?.finale) ids.push(ADVENT_FINALE.aura);
  if (record?.ornaments?.claimed?.includes("ornaments-24"))
    ids.push(GOLDEN_TICKET_ID);
  for (const week of RNGMAS_WEEKS)
    if (record?.golems?.[week.id]?.defeated) ids.push(week.reward);
  return [...new Set(ids)];
}

export function adventRewardFor(day) {
  if (day === ADVENT_FINALE.day)
    return {
      day,
      aura: ADVENT_FINALE.aura,
      item: RNGMAS_COSMETICS_BY_ID.get(ADVENT_FINALE.aura),
    };
  const door = ADVENT_DOORS.find((entry) => entry.day === day);
  if (!door) return null;
  return {
    day,
    ep: door.ep ?? 0,
    aura: door.aura ?? null,
    item: door.aura ? RNGMAS_COSMETICS_BY_ID.get(door.aura) : null,
  };
}

export function adventClaimableDays(record, at = gameNow()) {
  const claimed = new Set(record?.claimed ?? []);
  const days = [];
  for (let day = 1; day <= ADVENT_DAYS; day += 1) {
    if (claimed.has(day)) continue;
    if (adventDoorAt(day, at).openNow) days.push(day);
  }
  return days;
}

export function golemProgress(record, week) {
  const entry = record?.golems?.[week.id] ?? {
    damage: 0,
    defeated: false,
    strikes: 0,
  };
  return {
    ...entry,
    damage: Math.min(entry.damage, week.hp),
    remaining: Math.max(0, week.hp - entry.damage),
    fraction: Math.min(1, entry.damage / week.hp),
  };
}

export function winterChapterCount(record, week) {
  if (week.metric === "purchases") return record?.marketPurchases?.length ?? 0;
  if (week.metric === "exchanged") return record?.snowcoinsExchanged ?? 0;
  const entry = record?.golems?.[week.id];
  return week.metric === "damage" ? (entry?.damage ?? 0) : (entry?.count ?? 0);
}

// Keep Tasks and the global ready indicator in sync with expiring event claims.
export function winterReadyCount(record, at = gameNow()) {
  const status = rngmasStatus(at);
  if (!status.active) return 0;
  const festival = record?.festival;
  let ready = winterDailyTasks(at).filter(
    (task) =>
      !(festival?.daily?.claimed ?? []).includes(task.id) &&
      winterDailyProgress(festival?.daily, task) >= task.goal,
  ).length;
  ready += ORNAMENT_MILESTONES.filter(
    (milestone) =>
      !(record?.ornaments?.claimed ?? []).includes(milestone.id) &&
      (record?.claimed?.length ?? 0) >= milestone.at,
  ).length;
  ready += [...WINTER_SPECIAL_TASKS, ...WINTER_LIVE_EVENTS].filter(
    (mission) => {
      const claimed = mission.start
        ? festival?.live?.[mission.id]?.claimed
        : festival?.claimed?.includes(mission.id);
      return (
        !claimed &&
        (!mission.start || (at >= mission.start && at < mission.end)) &&
        winterFestivalCount(record, mission) >= mission.goal
      );
    },
  ).length;
  const week = status.week;
  if (
    week &&
    !record?.golems?.[week.id]?.defeated &&
    (winterChapterCount(record, week) >= week.goal ||
      winterChapterReady(record, week))
  )
    ready++;
  return ready;
}

// UI clocks must change chapters, daily doors and gatherings at the exact UTC edge.
export function nextRngmasBoundary(at = gameNow()) {
  const dates = [
    RNGMAS_START,
    RNGMAS_END,
    ...RNGMAS_WEEKS.flatMap((week) => [week.start, week.end]),
    ...WINTER_LIVE_EVENTS.flatMap((event) => [event.start, event.end]),
  ];
  if (at >= RNGMAS_START && at < RNGMAS_END)
    dates.push(Math.floor(at / RNGMAS_DAY_MS) * RNGMAS_DAY_MS + RNGMAS_DAY_MS);
  return Math.min(...dates.filter((date) => date > at));
}

// Where each cosmetic can be earned right now. `where` names a concrete
// destination (a task, a chapter, a calendar door, a market stall) so the
// collection card can say "Unlockable" and link straight to that place.
export function winterRewardSource(id) {
  const mission = [...WINTER_SPECIAL_TASKS, ...WINTER_LIVE_EVENTS].find(
    (item) => item.legacyReward === id || item.reward === id,
  );
  if (mission)
    return {
      label: mission.name,
      opensAt: mission.start ?? RNGMAS_START,
      closesAt: mission.end ?? RNGMAS_END,
      section: "tasks",
      where: mission.start
        ? `Tasks → RNGmas → Live events → ${mission.name}`
        : `Tasks → RNGmas → Missions → ${mission.name}`,
      route: "/tasks?event=rngmas",
    };
  const week = RNGMAS_WEEKS.find((item) => item.reward === id);
  if (week)
    return {
      label: `Chapter ${week.index} · ${week.name}`,
      opensAt: week.start,
      closesAt: week.end,
      section: "tasks",
      where: `Tasks → RNGmas → Weekly chapters → ${week.name}`,
      route: `/tasks?event=rngmas&week=${week.id}`,
    };
  if (id === "rngmas-gingerbread")
    return {
      label: "Advent door 24",
      opensAt: Date.UTC(2026, 11, 24),
      closesAt: Date.UTC(2026, 11, 25),
      section: "calendar",
      where: "Shop → RNGmas → Advent tree → Door 24",
      route: "/shop/rngmas",
    };
  if (id === "rngmas-star")
    return {
      label: "Solstice roll",
      opensAt: Date.UTC(2026, 11, 25),
      closesAt: Date.UTC(2026, 11, 26),
      section: "calendar",
      where: "Shop → RNGmas → Advent tree → Solstice roll",
      route: "/shop/rngmas",
    };
  if (WINTER_KEEPSAKES.some((item) => item.id === id))
    return {
      label: "Full-tree keepsake · 24 ornaments",
      opensAt: RNGMAS_START,
      closesAt: RNGMAS_END,
      section: "calendar",
      where: "Shop → RNGmas → Advent tree → Ornament track",
      route: "/shop/rngmas",
    };
  const item = ACTIVE_WINTER_MARKET.find(
    (item) => item.cosmetic === id || item.aura === id,
  );
  return item
    ? {
        label: `Winter market · ${item.price} Snowcoins`,
        opensAt: RNGMAS_WEEKS[winterMarketUnlockWeek(item) - 1].start,
        closesAt: RNGMAS_END,
        section: "market",
        where: `Shop → RNGmas → Market & exchange → ${item.name}`,
        route: "/shop/rngmas",
      }
    : null;
}

// A reward is unlockable when its source is open now and the player does not
// own it yet. This is the state the collection card turns into a link, so the
// label never promises a place that already closed.
export function winterRewardUnlockable(source, at = gameNow()) {
  return Boolean(source && at >= source.opensAt && at < source.closesAt);
}
