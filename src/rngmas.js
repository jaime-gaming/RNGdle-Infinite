// RETIREMENT: RNGmas 2026 is over. This module keeps only what players already
// earned (permanent auras, companion skins, the Frostfall keepsake theme),
// legacy history parsers, and the internal-only participant flag for future
// rewards. Do not reintroduce active event gameplay, shops, or decorations.
import { WINTER_COMPANION_SKINS } from "./winter-companions.js";

export const RNGMAS_ID = "rngmas-2026";
export const RNGMAS_START = Date.UTC(2026, 11, 1, 0, 0, 0);
export const RNGMAS_END = Date.UTC(2027, 0, 2, 0, 0, 0);
export const GOLDEN_TICKET_ID = "rngmas-golden-ticket";
export const SNOWCOIN_EXCHANGE_EP = 10000;
export const SNOWCOIN_EXCHANGE_CAP = 200;

export const FROSTFALL_KEEPSAKE_THEME = Object.freeze({
  id: "rngmas-frost",
  label: "Frostfall",
  accent: "#7dd3fc",
});

export function frostfallAvailable(record) {
  return record?.frostfallKeepsake === true;
}

export const RNGMAS_FAMILY = {
  id: "rngmas",
  label: "RNGmas 2026",
  blurb: "The December 2026 event, and the permanent looks it left behind.",
  font: '"Space Mono", monospace',
  tracking: "0.12em",
  casing: "uppercase",
  weight: 700,
  eventOnly: true,
};

export const WINTER_EXCLUSIVES = [
  ["lantern", "Lantern Keeper", "#451a03", "#fbbf24", "bell"],
  ["ribbon", "Ribbon Runner", "#4c0519", "#fda4af", "gift"],
  ["prism", "Ice Prism", "#172554", "#a5f3fc", "snow"],
  ["meteor", "Starfall Snow", "#312e81", "#c4b5fd", "star"],
  ["carol", "Carol Circuit", "#064e3b", "#6ee7b7", "bell"],
  ["parcel", "Northbound Parcel", "#7c2d12", "#fdba74", "gift"],
  ["midnight", "Midnight Wish", "#1e1b4b", "#f0abfc", "star"],
  ["velvet", "Velvet Noel", "#4c0519", "#fbbf24", "gift"],
  ["aurora", "Aurora Postcard", "#042f2e", "#67e8f9", "snow"],
  ["crown", "Solstice Crown", "#312e81", "#fde68a", "star"],
].map(([key, name, a, b, art]) => ({
  id: `rngmas-${key}`,
  name,
  kind: "aura",
  family: "rngmas",
  eventOnly: true,
  limited: true,
  swatch: [a, b],
  icon: "star",
  winterArt: art,
  description:
    "A permanent aura preserved from the retired RNGmas 2026 collection.",
}));

export const WINTER_KEEPSAKES = [
  {
    id: GOLDEN_TICKET_ID,
    name: "Golden Ticket",
    kind: "aura",
    family: "rngmas",
    eventOnly: true,
    limited: true,
    ornamentReward: true,
    swatch: ["#3f2d05", "#fde68a"],
    icon: "ticket",
    winterArt: "ticket",
    description:
      "Every door lit on the RNGmas 2026 tree. A permanent keepsake aura.",
  },
];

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
      "A permanent aura preserved from the retired RNGmas 2026 collection.",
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
      "A permanent aura preserved from the retired RNGmas 2026 collection.",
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
      "A permanent aura preserved from the retired RNGmas 2026 collection.",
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
      "A permanent aura preserved from the retired RNGmas 2026 collection.",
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
      "A permanent aura preserved from the retired RNGmas 2026 collection.",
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
      "A permanent aura preserved from the retired RNGmas 2026 advent calendar.",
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
      "A permanent aura preserved from the retired RNGmas 2026 solstice roll.",
  },
  ...WINTER_KEEPSAKES,
];

const AURA_IDS = new Set(RNGMAS_COSMETICS.map((item) => item.id));
const SKIN_IDS = new Set(WINTER_COMPANION_SKINS.map((item) => item.id));
const ALL_REWARD_IDS = new Set([...AURA_IDS, ...SKIN_IDS]);

export const LEGACY_CABIN_GIFT_IDS = new Set(["ep", "coins", "boost"]);

export const LEGACY_ADVENT_FINALE = Object.freeze({
  day: 25,
  aura: "rngmas-star",
});

export function legacyAdventReward(day) {
  if (day === 25) return { day: 25, aura: "rngmas-star", ep: 0 };
  if (day === 24) return { day: 24, aura: "rngmas-gingerbread", ep: 0 };
  if (Number.isInteger(day) && day >= 1 && day <= 23)
    return { day, aura: null, ep: 1 };
  return null;
}

export const LEGACY_RNGMAS_WEEKS = [
  { id: "hollow", reward: "rngmas-hollow" },
  { id: "ember", reward: "rngmas-ember" },
  { id: "frost", reward: "rngmas-frost" },
  { id: "golem", reward: "rngmas-golem" },
  { id: "newyear", reward: "rngmas-newyear" },
];

export const LEGACY_WINTER_MISSIONS = [
  {
    id: "lantern-run",
    reward: "winter-lantern-moth",
    legacyReward: "rngmas-lantern",
  },
  { id: "ribbon-hunt", reward: null, legacyReward: "rngmas-ribbon" },
  { id: "prism-set", reward: null, legacyReward: "rngmas-prism" },
  {
    id: "meteor-watch",
    live: true,
    reward: "winter-holly-corvid",
    legacyReward: "rngmas-meteor",
  },
  {
    id: "bell-relay",
    live: true,
    reward: "winter-snow-owl",
    legacyReward: "rngmas-carol",
  },
  {
    id: "gift-drive",
    live: true,
    reward: "winter-parcel-kit",
    legacyReward: "rngmas-parcel",
  },
  {
    id: "midnight-wishes",
    live: true,
    reward: "rngmas-midnight",
    legacyReward: "rngmas-midnight",
  },
  ...[
    "tree-lighting",
    "sleigh-post",
    "winter-bakery",
    "ribbon-workshop",
    "christmas-feast",
    "snow-lanterns",
    "first-sunrise",
    "commission-pine-route",
    "commission-even-parcels",
    "commission-bell-trios",
    "commission-pantry-list",
    "commission-odd-postcodes",
    "commission-matching-ribbons",
    "commission-snowy-route",
    "commission-last-lights",
  ].map((id) => ({ id, live: true, reward: null, legacyReward: null })),
];

export const LEGACY_WINTER_MARKET = [
  { id: "snow-spark", price: 10 },
  { id: "snow-surge", price: 15 },
  { id: "snow-overdrive", price: 20 },
  { id: "snow-surge-bundle", price: 40, legacyPrice: 60 },
  { id: "snow-overdrive-bundle", price: 55, legacyPrice: 90 },
  { id: "snow-velvet", price: 60, aura: "rngmas-velvet" },
  { id: "snow-aurora", price: 100, aura: "rngmas-aurora" },
  { id: "snow-crown", price: 140, aura: "rngmas-crown" },
  { id: "snow-polar-axolotl", price: 100, cosmetic: "winter-polar-axolotl" },
];

const RNGMAS_HISTORY_TYPES = new Set([
  "advent-claim",
  "golem-smash",
  "golem-reward",
  "winter-cabin",
  "winter-exchange",
  "winter-reward",
  "winter-market",
  "winter-daily",
  "winter-ornament",
]);

const isRecord = (value) =>
  !!value && typeof value === "object" && !Array.isArray(value);
const positiveInt = (value) => Number.isSafeInteger(value) && value > 0;

export function emptyRngmas() {
  return {
    id: RNGMAS_ID,
    participant: false,
    auras: [],
    skins: [],
    frostfallKeepsake: false,
    retired: true,
  };
}

export function earliestRngmasHistoryAt(history = []) {
  let earliest = null;
  if (!Array.isArray(history)) return null;
  for (const entry of history) {
    if (!entry || !RNGMAS_HISTORY_TYPES.has(entry.type)) continue;
    if (
      positiveInt(entry.at) &&
      entry.at <= 8640000000000000 &&
      (earliest === null || entry.at < earliest)
    )
      earliest = entry.at;
  }
  return earliest;
}

export function parseRngmas(value, receipts = {}) {
  const owned = Array.isArray(receipts.owned) ? receipts.owned : [];
  const history = Array.isArray(receipts.history) ? receipts.history : [];
  const events = isRecord(receipts.events) ? receipts.events : {};
  const stored =
    isRecord(value) && (value.id === undefined || value.id === RNGMAS_ID)
      ? value
      : null;

  const auras = new Set();
  const skins = new Set();
  const addReward = (id) => {
    if (AURA_IDS.has(id)) auras.add(id);
    else if (SKIN_IDS.has(id)) skins.add(id);
  };

  for (const id of owned) addReward(id);

  if (stored) {
    if (Array.isArray(stored.auras)) {
      for (const id of stored.auras) addReward(id);
    }
    if (Array.isArray(stored.skins)) {
      for (const id of stored.skins) addReward(id);
    }
    if (Array.isArray(stored.claimed) && stored.claimed.includes(24))
      addReward("rngmas-gingerbread");
    if (stored.finale === true) addReward("rngmas-star");
    if (
      Array.isArray(stored.ornaments?.claimed) &&
      stored.ornaments.claimed.includes("ornaments-24")
    )
      addReward(GOLDEN_TICKET_ID);
    if (isRecord(stored.golems)) {
      for (const week of LEGACY_RNGMAS_WEEKS) {
        if (stored.golems[week.id]?.defeated === true) addReward(week.reward);
      }
    }
    if (Array.isArray(stored.marketPurchases)) {
      for (const item of LEGACY_WINTER_MARKET) {
        if (
          (item.aura || item.cosmetic) &&
          stored.marketPurchases.includes(item.id)
        )
          addReward(item.aura || item.cosmetic);
      }
    }
    if (isRecord(stored.festival)) {
      const rewardClaims = Array.isArray(stored.festival.rewardClaims)
        ? stored.festival.rewardClaims
        : [];
      for (const mission of LEGACY_WINTER_MISSIONS) {
        const claimed = mission.live
          ? stored.festival.live?.[mission.id]?.claimed === true
          : Array.isArray(stored.festival.claimed) &&
            stored.festival.claimed.includes(mission.id);
        if (!claimed) continue;
        const reward = rewardClaims.includes(mission.id)
          ? mission.reward
          : mission.legacyReward;
        if (reward) addReward(reward);
      }
    }
  }

  for (const entry of history) {
    if (!entry || !RNGMAS_HISTORY_TYPES.has(entry.type)) continue;
    if (entry.productId && ALL_REWARD_IDS.has(entry.productId))
      addReward(entry.productId);
    if (
      entry.type === "winter-ornament" &&
      entry.milestoneId === "ornaments-24"
    )
      addReward(GOLDEN_TICKET_ID);
  }

  const frostfallKeepsake =
    stored?.frostfallKeepsake === true ||
    auras.has(GOLDEN_TICKET_ID) ||
    (Array.isArray(stored?.ornaments?.claimed) &&
      stored.ornaments.claimed.includes("ornaments-24"));

  const hasLegacyActivity =
    stored !== null &&
    (stored.participant === true ||
      (Array.isArray(stored.claimed) && stored.claimed.length > 0) ||
      (Array.isArray(stored.ornaments?.claimed) &&
        stored.ornaments.claimed.length > 0) ||
      stored.finale === true ||
      stored.cabinGift === true ||
      (Array.isArray(stored.cabinGifts) && stored.cabinGifts.length > 0) ||
      positiveInt(stored.snowcoinsEarned) ||
      positiveInt(stored.snowcoinsExchanged) ||
      (Array.isArray(stored.marketPurchases) &&
        stored.marketPurchases.length > 0) ||
      (isRecord(stored.festival) &&
        (positiveInt(stored.festival.rolls) ||
          positiveInt(stored.festival.seven) ||
          (Array.isArray(stored.festival.digits) &&
            stored.festival.digits.length > 0) ||
          (Array.isArray(stored.festival.claimed) &&
            stored.festival.claimed.length > 0) ||
          Object.values(stored.festival.live ?? {}).some(
            (entry) =>
              positiveInt(entry?.count) ||
              (Array.isArray(entry?.digits) && entry.digits.length > 0) ||
              entry?.claimed === true,
          ))) ||
      (isRecord(stored.golems) &&
        Object.values(stored.golems).some(
          (entry) =>
            entry?.defeated === true ||
            positiveInt(entry?.damage) ||
            positiveInt(entry?.count) ||
            positiveInt(entry?.strikes) ||
            positiveInt(entry?.gameRounds) ||
            positiveInt(entry?.gameTurns) ||
            positiveInt(entry?.rollMarks) ||
            entry?.armed === true,
        )));

  const hasHistory = history.some(
    (entry) => entry && RNGMAS_HISTORY_TYPES.has(entry.type),
  );
  const hasEventTimestamp = positiveInt(events[RNGMAS_ID]?.at);
  const participant = Boolean(
    hasEventTimestamp ||
    hasLegacyActivity ||
    hasHistory ||
    auras.size > 0 ||
    skins.size > 0 ||
    frostfallKeepsake,
  );

  return {
    id: RNGMAS_ID,
    participant,
    auras: [...auras],
    skins: [...skins],
    frostfallKeepsake,
    retired: true,
  };
}

export function rngmasRewardIds(record) {
  return [
    ...(Array.isArray(record?.auras)
      ? record.auras.filter((id) => AURA_IDS.has(id))
      : []),
    ...(Array.isArray(record?.skins)
      ? record.skins.filter((id) => SKIN_IDS.has(id))
      : []),
  ];
}
