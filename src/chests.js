import manifest from "./data/game-index.json" with { type: "json" };
import { PETS } from "./pets.js";
import { randomInt, randomUnit } from "./random.js";

export const CHEST_DIGIT_COUNT = 6;
export const CHEST_BPEP_FALLBACK_EP = 65;

export const CHEST_REWARD_TIERS = Object.freeze([
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
]);

const TIER_ORDER = Object.freeze([
  "trash",
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
]);

const TIER_LABELS = Object.freeze({
  trash: "Trash",
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  anomaly: "Anomaly",
  mythic: "Mythic",
  godly: "Godly",
});

const TIER_COLORS = Object.freeze({
  trash: "#6b7280",
  common: "#94a3b8",
  uncommon: "#22c55e",
  rare: "#3b82f6",
  epic: "#a855f7",
  anomaly: "#f59e0b",
  mythic: "#ec4899",
  godly: "#eab308",
});

const TIER_RANK = new Map(TIER_ORDER.map((id, index) => [id, index]));

export function tierLabel(tier) {
  return TIER_LABELS[tier] ?? tier;
}

export function tierColor(tier) {
  return TIER_COLORS[tier] ?? TIER_COLORS.common;
}

export function tierRank(tier) {
  return TIER_RANK.get(tier) ?? 0;
}

export function tierAtLeast(tier, minTier) {
  return tierRank(tier) >= tierRank(minTier);
}

export function numberToChestDigits(number) {
  if (!Number.isInteger(number) || number < 0 || number > 1_000_000) {
    throw new RangeError(
      "Chest number must be an integer between 0 and 1,000,000.",
    );
  }
  if (number === 1_000_000) return [10, 0, 0, 0, 0, 0];
  const digits = new Array(CHEST_DIGIT_COUNT);
  let remaining = number;
  for (let i = CHEST_DIGIT_COUNT - 1; i >= 0; i -= 1) {
    digits[i] = remaining % 10;
    remaining = Math.floor(remaining / 10);
  }
  return digits;
}

export function chestDigitsToNumber(digits) {
  if (!Array.isArray(digits) || digits.length !== CHEST_DIGIT_COUNT)
    return null;
  if (digits[0] === 10 && digits.slice(1).every((value) => value === 0)) {
    return 1_000_000;
  }
  let total = 0;
  for (let i = 0; i < CHEST_DIGIT_COUNT; i += 1) {
    const d = digits[i];
    if (!Number.isInteger(d) || d < 0 || d > 9) return null;
    total = total * 10 + d;
  }
  return total;
}

export function formatChestNumber(number) {
  return Number.isInteger(number) ? number.toLocaleString("en-US") : "0";
}

export function chestDigitLabel(digit) {
  if (digit === 10) return "10";
  return Number.isInteger(digit) && digit >= 0 && digit <= 9
    ? String(digit)
    : "?";
}

export const CHEST_FAMILY = Object.freeze({
  id: "vault",
  label: "Vault",
  blurb: "Permanent auras pulled from Shop chests.",
  font: '"Space Mono", monospace',
  tracking: "0.08em",
  casing: "uppercase",
  weight: 700,
  eventOnly: true,
});

export const CHEST_AURAS = Object.freeze([
  Object.freeze({
    id: "chest-brass",
    kind: "aura",
    name: "Brass Latch",
    family: "vault",
    chestOnly: true,
    eventOnly: true,
    minTier: "common",
    duplicateEP: 85_000,
    swatch: ["#2e2112", "#d4a44e"],
    icon: "orbit",
    description:
      "Brushed clockmaker brass frame with corner rivets, an engraved bezel ring and a warm sliding catchlight. Pulled from chests only.",
  }),
  Object.freeze({
    id: "chest-sapphire",
    kind: "aura",
    name: "Vault Sapphire",
    family: "vault",
    chestOnly: true,
    eventOnly: true,
    minTier: "rare",
    duplicateEP: 210_000,
    swatch: ["#0e2444", "#5aa8ff"],
    icon: "frost",
    description:
      "Cut sapphire plate with diagonal facet sheen, an octagonal gem seal and pale ice glints. Pulled from Rare or higher chest draws.",
  }),
  Object.freeze({
    id: "chest-amethyst",
    kind: "aura",
    name: "Relic Amethyst",
    family: "vault",
    chestOnly: true,
    eventOnly: true,
    minTier: "epic",
    duplicateEP: 420_000,
    swatch: ["#26103c", "#c084fc"],
    icon: "prism",
    description:
      "Smoky plum quartz framed by twin crystal spires and a rotating twelve-point seal. Pulled from Epic or higher chest draws.",
  }),
  Object.freeze({
    id: "chest-sunfire",
    kind: "aura",
    name: "Gilded Sunfire",
    family: "vault",
    chestOnly: true,
    eventOnly: true,
    minTier: "mythic",
    duplicateEP: 1_150_000,
    swatch: ["#43131b", "#fb923c"],
    icon: "ember",
    description:
      "Dark forged bronze with a solar astrolabe ring, winged crest and rising warm embers. Pulled from Mythic or Godly chest draws.",
  }),
  Object.freeze({
    id: "chest-sovereign",
    kind: "aura",
    name: "Sovereign Crown",
    family: "vault",
    chestOnly: true,
    eventOnly: true,
    minTier: "godly",
    duplicateEP: 2_250_000,
    swatch: ["#261905", "#facc15"],
    icon: "spark",
    description:
      "Obsidian and bullion box with a counter-rotating sunburst engraving, stepped cornice trim and a crown crest. Pulled from Godly chest draws.",
  }),
]);

export const chestAuraById = new Map(
  CHEST_AURAS.map((aura) => [aura.id, aura]),
);

export const SEASON_AURA_CATALOG = Object.freeze([
  Object.freeze({
    id: "pass-zero-mark",
    seasonId: "season-3",
    name: "Vault Latch",
    track: "free",
    level: 10,
    minTier: "rare",
    duplicateEP: 190_000,
    swatch: ["#271e16", "#ff9f1c"],
  }),
  Object.freeze({
    id: "pass-silver-thread",
    seasonId: "season-3",
    name: "Gilded Seam",
    track: "premium",
    level: 20,
    minTier: "epic",
    duplicateEP: 420_000,
    swatch: ["#3a1e06", "#ffd166"],
  }),
]);

export const seasonAuraById = new Map(
  SEASON_AURA_CATALOG.map((aura) => [aura.id, aura]),
);

export const SHOP_AURA_CATALOG = Object.freeze([
  Object.freeze({
    id: "starfall",
    name: "Starfall",
    price: 40_000,
    poolTier: "rare",
    swatch: ["#5b6ee1", "#a78bfa"],
  }),
  Object.freeze({
    id: "tidepool",
    name: "Tidepool",
    price: 100_000,
    poolTier: "rare",
    swatch: ["#0891b2", "#67e8f9"],
  }),
  Object.freeze({
    id: "aurora",
    name: "Aurora",
    price: 200_000,
    poolTier: "rare",
    swatch: ["#059669", "#38bdf8"],
  }),
  Object.freeze({
    id: "static",
    name: "Static",
    price: 260_000,
    poolTier: "epic",
    swatch: ["#334155", "#cbd5e1"],
  }),
  Object.freeze({
    id: "frostglass",
    name: "Frostglass",
    price: 320_000,
    poolTier: "epic",
    swatch: ["#38bdf8", "#e0f2fe"],
  }),
  Object.freeze({
    id: "downpour",
    name: "Downpour",
    price: 380_000,
    poolTier: "epic",
    swatch: ["#1e40af", "#60a5fa"],
  }),
  Object.freeze({
    id: "verdant",
    name: "Verdant",
    price: 450_000,
    poolTier: "epic",
    swatch: ["#15803d", "#4ade80"],
  }),
  Object.freeze({
    id: "nebula",
    name: "Nebula",
    price: 520_000,
    poolTier: "epic",
    swatch: ["#6d28d9", "#c084fc"],
  }),
  Object.freeze({
    id: "emberwake",
    name: "Emberwake",
    price: 600_000,
    poolTier: "epic",
    swatch: ["#ea580c", "#fbbf24"],
  }),
  Object.freeze({
    id: "halcyon",
    name: "Halcyon",
    price: 640_000,
    poolTier: "anomaly",
    swatch: ["#0f766e", "#5eead4"],
  }),
  Object.freeze({
    id: "solstice",
    name: "Solstice",
    price: 780_000,
    poolTier: "anomaly",
    swatch: ["#b45309", "#facc15"],
  }),
  Object.freeze({
    id: "bitstorm",
    name: "Bitstorm",
    price: 880_000,
    poolTier: "anomaly",
    swatch: ["#0369a1", "#22d3ee"],
  }),
  Object.freeze({
    id: "orbit",
    name: "Orbit",
    price: 900_000,
    poolTier: "anomaly",
    swatch: ["#4338ca", "#818cf8"],
  }),
  Object.freeze({
    id: "lumen",
    name: "Lumen",
    price: 1_050_000,
    poolTier: "anomaly",
    swatch: ["#a16207", "#fde047"],
  }),
  Object.freeze({
    id: "circuit",
    name: "Circuit",
    price: 1_200_000,
    poolTier: "anomaly",
    swatch: ["#047857", "#34d399"],
  }),
  Object.freeze({
    id: "blueprint",
    name: "Blueprint",
    price: 1_450_000,
    poolTier: "mythic",
    swatch: ["#1d4ed8", "#93c5fd"],
  }),
  Object.freeze({
    id: "eclipse",
    name: "Eclipse",
    price: 1_500_000,
    poolTier: "mythic",
    swatch: ["#1e1b4b", "#f59e0b"],
  }),
  Object.freeze({
    id: "glitch",
    name: "Glitch",
    price: 1_650_000,
    poolTier: "mythic",
    swatch: ["#be185d", "#22d3ee"],
  }),
  Object.freeze({
    id: "scramble",
    name: "Scramble",
    price: 1_800_000,
    poolTier: "mythic",
    swatch: ["#4c1d95", "#a78bfa"],
  }),
  Object.freeze({
    id: "obsidian",
    name: "Obsidian",
    price: 1_900_000,
    poolTier: "mythic",
    swatch: ["#18181b", "#71717a"],
  }),
  Object.freeze({
    id: "prism",
    name: "Prism",
    price: 2_300_000,
    poolTier: "mythic",
    swatch: ["#ec4899", "#38bdf8"],
  }),
  Object.freeze({
    id: "inkblot",
    name: "Inkblot",
    price: 2_400_000,
    poolTier: "godly",
    swatch: ["#0f172a", "#94a3b8"],
  }),
  Object.freeze({
    id: "monolith",
    name: "Monolith",
    price: 2_700_000,
    poolTier: "godly",
    swatch: ["#27272a", "#d4d4d8"],
  }),
  Object.freeze({
    id: "hexdump",
    name: "Hexdump",
    price: 3_000_000,
    poolTier: "godly",
    swatch: ["#064e3b", "#10b981"],
  }),
  Object.freeze({
    id: "singularity",
    name: "Singularity",
    price: 3_500_000,
    poolTier: "godly",
    swatch: ["#312e81", "#f472b6"],
  }),
  Object.freeze({
    id: "chrono",
    name: "Chrono",
    price: 4_200_000,
    poolTier: "godly",
    swatch: ["#78350f", "#fbbf24"],
  }),
]);

export const shopAuraById = new Map(
  SHOP_AURA_CATALOG.map((aura) => [aura.id, aura]),
);

export const SHOP_AURA_POOLS = Object.freeze({
  rare: Object.freeze(
    SHOP_AURA_CATALOG.filter((item) => item.poolTier === "rare").map(
      (item) => item.id,
    ),
  ),
  epic: Object.freeze(
    SHOP_AURA_CATALOG.filter((item) => item.poolTier === "epic").map(
      (item) => item.id,
    ),
  ),
  anomaly: Object.freeze(
    SHOP_AURA_CATALOG.filter((item) => item.poolTier === "anomaly").map(
      (item) => item.id,
    ),
  ),
  mythic: Object.freeze(
    SHOP_AURA_CATALOG.filter((item) => item.poolTier === "mythic").map(
      (item) => item.id,
    ),
  ),
  godly: Object.freeze(
    SHOP_AURA_CATALOG.filter((item) => item.poolTier === "godly").map(
      (item) => item.id,
    ),
  ),
});

export const CHESTS = Object.freeze([
  Object.freeze({
    id: "chest-common",
    tier: "common",
    minTier: "common",
    name: "Common Chest",
    shortName: "Common",
    price: 175_000,
    referenceValue: 175_000,
    shopAvailable: true,
    seasonal: false,
    accent: "#94a3b8",
    blurb: "Any number from Common to Godly.",
  }),
  Object.freeze({
    id: "chest-rare",
    tier: "rare",
    minTier: "rare",
    name: "Rare Chest",
    shortName: "Rare",
    price: 500_000,
    referenceValue: 500_000,
    shopAvailable: true,
    seasonal: false,
    accent: "#3b82f6",
    blurb: "Guaranteed Rare or higher. Adds Shop auras and Vault Sapphire.",
  }),
  Object.freeze({
    id: "chest-epic",
    tier: "epic",
    minTier: "epic",
    name: "Epic Chest",
    shortName: "Epic",
    price: 1_100_000,
    referenceValue: 1_100_000,
    shopAvailable: true,
    seasonal: false,
    accent: "#a855f7",
    blurb: "Guaranteed Epic or higher. Higher jackpot EP, skip and aura odds.",
  }),
  Object.freeze({
    id: "chest-mythic",
    tier: "mythic",
    minTier: "mythic",
    name: "Mythic Chest",
    shortName: "Mythic",
    price: 3_000_000,
    referenceValue: 3_000_000,
    shopAvailable: true,
    seasonal: false,
    accent: "#ec4899",
    blurb: "Mythic and Godly numbers only. Includes Gilded Sunfire.",
  }),
  Object.freeze({
    id: "chest-godly",
    tier: "godly",
    minTier: "godly",
    name: "Godly Chest",
    shortName: "Godly",
    price: 6_500_000,
    referenceValue: 6_500_000,
    shopAvailable: true,
    seasonal: false,
    accent: "#eab308",
    blurb: "Godly numbers only. Top EP jackpots and Sovereign Crown.",
  }),
]);

export const SEASONAL_CHESTS_BY_SEASON = Object.freeze({
  "season-3": Object.freeze([
    Object.freeze({
      id: "chest-s3-common",
      tier: "common",
      minTier: "common",
      name: "Season 3 Chest",
      shortName: "S3 Common",
      price: 0,
      referenceValue: 175_000,
      shopAvailable: false,
      seasonal: true,
      seasonId: "season-3",
      seasonNumber: 3,
      seasonName: "Chests, Chests, Chests!",
      overflowDefault: false,
      accent: "#ff9f1c",
      seasonAuras: Object.freeze(["pass-zero-mark", "pass-silver-thread"]),
      blurb:
        "Earned only in the Season 3 Battle Pass. Draws Common to Godly with seasonal pass rewards and a chance at Season 3 auras.",
    }),
    Object.freeze({
      id: "chest-s3-rare",
      tier: "rare",
      minTier: "rare",
      name: "Season 3 Rare Chest",
      shortName: "S3 Rare",
      price: 0,
      referenceValue: 500_000,
      shopAvailable: false,
      seasonal: true,
      seasonId: "season-3",
      seasonNumber: 3,
      seasonName: "Chests, Chests, Chests!",
      overflowDefault: false,
      accent: "#ff9f1c",
      seasonAuras: Object.freeze(["pass-zero-mark", "pass-silver-thread"]),
      blurb:
        "Earned only in the Season 3 Battle Pass. Guaranteed Rare or higher with better odds for Vault Latch and Gilded Seam.",
    }),
    Object.freeze({
      id: "chest-s3-epic",
      tier: "epic",
      minTier: "epic",
      name: "Season 3 Epic Chest",
      shortName: "S3 Epic",
      price: 0,
      referenceValue: 1_100_000,
      shopAvailable: false,
      seasonal: true,
      seasonId: "season-3",
      seasonNumber: 3,
      seasonName: "Chests, Chests, Chests!",
      overflowDefault: false,
      accent: "#ff9f1c",
      seasonAuras: Object.freeze(["pass-zero-mark", "pass-silver-thread"]),
      blurb:
        "Earned only on the Season 3 Battle Pass. Guaranteed Epic or higher with top seasonal aura odds.",
    }),
  ]),
});

export const SEASONAL_UPGRADABLE_CHESTS_BY_SEASON = Object.freeze({
  "season-3": Object.freeze([
    Object.freeze({
      id: "chest-s3-upgradable",
      tier: "common",
      minTier: "common",
      name: "Upgradable Season 3 Chest",
      shortName: "S3 Upgradable",
      price: 0,
      referenceValue: 520_000,
      shopAvailable: false,
      seasonal: true,
      upgradable: true,
      seasonId: "season-3",
      seasonNumber: 3,
      seasonName: "Chests, Chests, Chests!",
      overflowDefault: true,
      accent: "#ff9f1c",
      seasonAuras: Object.freeze(["pass-zero-mark", "pass-silver-thread"]),
      blurb:
        "Earned on the Season 3 Battle Pass and every 500 overflow BPEP. Strike 4 times to upgrade its rarity before drawing your number.",
    }),
  ]),
});

export const SEASONAL_CHESTS = Object.freeze(
  Object.values(SEASONAL_CHESTS_BY_SEASON).flat(),
);

export const SEASONAL_UPGRADABLE_CHESTS = Object.freeze(
  Object.values(SEASONAL_UPGRADABLE_CHESTS_BY_SEASON).flat(),
);

export const ALL_CHESTS = Object.freeze([
  ...CHESTS,
  ...SEASONAL_CHESTS,
  ...SEASONAL_UPGRADABLE_CHESTS,
]);
export const chestById = new Map(ALL_CHESTS.map((chest) => [chest.id, chest]));

function normalizeSeasonKey(seasonIdOrNumber) {
  if (
    typeof seasonIdOrNumber === "number" &&
    Number.isInteger(seasonIdOrNumber)
  ) {
    return `season-${seasonIdOrNumber}`;
  }
  if (typeof seasonIdOrNumber === "string" && seasonIdOrNumber.trim()) {
    return seasonIdOrNumber.trim();
  }
  return "";
}

export function seasonalChestsForSeason(seasonIdOrNumber) {
  const key = normalizeSeasonKey(seasonIdOrNumber);
  return SEASONAL_CHESTS_BY_SEASON[key] ?? [];
}

export function seasonalUpgradableChestsForSeason(seasonIdOrNumber) {
  const key = normalizeSeasonKey(seasonIdOrNumber);
  return SEASONAL_UPGRADABLE_CHESTS_BY_SEASON[key] ?? [];
}

export function seasonalBankableChestsForSeason(seasonIdOrNumber) {
  return [
    ...seasonalUpgradableChestsForSeason(seasonIdOrNumber),
    ...seasonalChestsForSeason(seasonIdOrNumber),
  ];
}

export function seasonalOverflowChestFor(seasonIdOrNumber) {
  const upgradable = seasonalUpgradableChestsForSeason(seasonIdOrNumber);
  const foundUpgradable = upgradable.find((item) => item.overflowDefault);
  if (foundUpgradable) return foundUpgradable;
  const list = seasonalChestsForSeason(seasonIdOrNumber);
  return list.find((item) => item.overflowDefault) ?? list[0] ?? null;
}

export function seasonAurasForSeason(seasonIdOrNumber) {
  const key = normalizeSeasonKey(seasonIdOrNumber);
  return SEASON_AURA_CATALOG.filter((aura) => aura.seasonId === key);
}

export const CHEST_REWARD_TABLES = Object.freeze({
  common: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 52,
      min: 16_000,
      max: 32_000,
      step: 2_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 40_000,
      max: 64_000,
      step: 4_000,
    }),
    Object.freeze({ kind: "bpep", weight: 16, min: 60, max: 120, step: 20 }),
    Object.freeze({
      kind: "boost",
      weight: 10,
      boostId: "boost-spark",
      charges: 1,
    }),
    Object.freeze({ kind: "skip", weight: 5, count: 1, duplicateEP: 45_000 }),
    Object.freeze({
      kind: "aura",
      weight: 5,
      auraId: "chest-brass",
      duplicateEP: 80_000,
    }),
  ]),
  uncommon: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 48,
      min: 30_000,
      max: 54_000,
      step: 4_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 13,
      min: 72_000,
      max: 104_000,
      step: 8_000,
    }),
    Object.freeze({ kind: "bpep", weight: 17, min: 100, max: 180, step: 20 }),
    Object.freeze({
      kind: "boost",
      weight: 10,
      boostId: "boost-spark",
      charges: 1,
    }),
    Object.freeze({ kind: "skip", weight: 6, count: 1, duplicateEP: 58_000 }),
    Object.freeze({
      kind: "aura",
      weight: 6,
      auraId: "chest-brass",
      duplicateEP: 80_000,
    }),
  ]),
  rare: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 46,
      min: 60_000,
      max: 100_000,
      step: 5_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 120_000,
      max: 170_000,
      step: 10_000,
    }),
    Object.freeze({ kind: "bpep", weight: 15, min: 140, max: 220, step: 20 }),
    Object.freeze({
      kind: "boost",
      weight: 10,
      boostId: "boost-surge",
      charges: 1,
    }),
    Object.freeze({ kind: "skip", weight: 6, count: 1, duplicateEP: 80_000 }),
    Object.freeze({
      kind: "shop-aura",
      weight: 6,
      poolTier: "rare",
      duplicateEP: 110_000,
    }),
    Object.freeze({
      kind: "aura",
      weight: 5,
      auraId: "chest-sapphire",
      duplicateEP: 185_000,
    }),
  ]),
  epic: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 43,
      min: 430_000,
      max: 630_000,
      step: 10_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 13,
      min: 800_000,
      max: 1_040_000,
      step: 20_000,
    }),
    Object.freeze({ kind: "bpep", weight: 12, min: 300, max: 460, step: 40 }),
    Object.freeze({
      kind: "boost",
      weight: 9,
      boostId: "boost-surge",
      charges: 1,
    }),
    Object.freeze({ kind: "skip", weight: 5, count: 1, duplicateEP: 175_000 }),
    Object.freeze({
      kind: "chest",
      weight: 5,
      chestId: "chest-common",
      count: 1,
    }),
    Object.freeze({ kind: "pet", weight: 3, duplicateEP: 380_000 }),
    Object.freeze({
      kind: "shop-aura",
      weight: 5,
      poolTier: "epic",
      duplicateEP: 350_000,
    }),
    Object.freeze({
      kind: "aura",
      weight: 5,
      auraId: "chest-amethyst",
      duplicateEP: 480_000,
    }),
  ]),
  anomaly: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 40,
      min: 650_000,
      max: 910_000,
      step: 20_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 13,
      min: 1_180_000,
      max: 1_500_000,
      step: 20_000,
    }),
    Object.freeze({
      kind: "bpep",
      weight: 11,
      min: 400,
      max: 600,
      step: 40,
    }),
    Object.freeze({
      kind: "boost",
      weight: 9,
      boostId: "boost-overdrive",
      charges: 1,
    }),
    Object.freeze({ kind: "skip", weight: 5, count: 1, duplicateEP: 220_000 }),
    Object.freeze({
      kind: "chest",
      weight: 5,
      chestId: "chest-rare",
      count: 1,
    }),
    Object.freeze({ kind: "pet", weight: 4, duplicateEP: 540_000 }),
    Object.freeze({
      kind: "shop-aura",
      weight: 7,
      poolTier: "anomaly",
      duplicateEP: 560_000,
    }),
    Object.freeze({
      kind: "aura",
      weight: 6,
      auraId: "chest-amethyst",
      duplicateEP: 480_000,
    }),
  ]),
  mythic: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 39,
      min: 1_250_000,
      max: 1_750_000,
      step: 25_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 2_200_000,
      max: 2_900_000,
      step: 50_000,
    }),
    Object.freeze({
      kind: "bpep",
      weight: 10,
      min: 560,
      max: 840,
      step: 40,
    }),
    Object.freeze({
      kind: "boost",
      weight: 8,
      boostId: "boost-overdrive",
      charges: 2,
    }),
    Object.freeze({ kind: "skip", weight: 5, count: 1, duplicateEP: 230_000 }),
    Object.freeze({
      kind: "chest",
      weight: 6,
      chestId: "chest-epic",
      count: 1,
    }),
    Object.freeze({ kind: "pet", weight: 5, duplicateEP: 980_000 }),
    Object.freeze({
      kind: "shop-aura",
      weight: 8,
      poolTier: "mythic",
      duplicateEP: 940_000,
    }),
    Object.freeze({
      kind: "aura",
      weight: 7,
      auraId: "chest-sunfire",
      duplicateEP: 1_000_000,
    }),
  ]),
  godly: Object.freeze([
    Object.freeze({
      kind: "ep",
      weight: 36,
      min: 4_500_000,
      max: 5_900_000,
      step: 50_000,
    }),
    Object.freeze({
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 7_100_000,
      max: 8_700_000,
      step: 100_000,
    }),
    Object.freeze({
      kind: "bpep",
      weight: 9,
      min: 950,
      max: 1_400,
      step: 50,
    }),
    Object.freeze({
      kind: "boost",
      weight: 8,
      boostId: "boost-overdrive",
      charges: 2,
    }),
    Object.freeze({ kind: "skip", weight: 5, count: 1, duplicateEP: 380_000 }),
    Object.freeze({
      kind: "chest",
      weight: 7,
      chestId: "chest-mythic",
      count: 1,
    }),
    Object.freeze({ kind: "pet", weight: 6, duplicateEP: 2_500_000 }),
    Object.freeze({
      kind: "shop-aura",
      weight: 9,
      poolTier: "godly",
      duplicateEP: 2_400_000,
    }),
    Object.freeze({
      kind: "aura",
      weight: 8,
      auraId: "chest-sovereign",
      duplicateEP: 2_550_000,
    }),
  ]),
});

export const SEASONAL_REWARD_TABLES = Object.freeze({
  "season-3": Object.freeze({
    common: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 47,
        min: 17_000,
        max: 33_000,
        step: 2_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 11,
        min: 42_000,
        max: 66_000,
        step: 4_000,
      }),
      Object.freeze({ kind: "bpep", weight: 22, min: 80, max: 150, step: 10 }),
      Object.freeze({
        kind: "boost",
        weight: 14,
        boostId: "boost-spark",
        charges: 1,
      }),
      Object.freeze({ kind: "skip", weight: 6, count: 1, duplicateEP: 45_000 }),
    ]),
    uncommon: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 43,
        min: 30_000,
        max: 54_000,
        step: 4_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 12,
        min: 72_000,
        max: 104_000,
        step: 8_000,
      }),
      Object.freeze({ kind: "bpep", weight: 23, min: 120, max: 200, step: 20 }),
      Object.freeze({
        kind: "boost",
        weight: 14,
        boostId: "boost-spark",
        charges: 1,
      }),
      Object.freeze({ kind: "skip", weight: 8, count: 1, duplicateEP: 58_000 }),
    ]),
    rare: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 40,
        min: 64_000,
        max: 104_000,
        step: 5_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 12,
        min: 125_000,
        max: 175_000,
        step: 10_000,
      }),
      Object.freeze({ kind: "bpep", weight: 20, min: 180, max: 280, step: 20 }),
      Object.freeze({
        kind: "boost",
        weight: 12,
        boostId: "boost-surge",
        charges: 1,
      }),
      Object.freeze({ kind: "skip", weight: 7, count: 1, duplicateEP: 82_000 }),
      Object.freeze({
        kind: "chest",
        weight: 4,
        chestId: "chest-s3-common",
        count: 1,
      }),
      Object.freeze({
        kind: "season-aura",
        weight: 5,
        seasonId: "season-3",
        auraId: "pass-zero-mark",
        duplicateEP: 190_000,
      }),
    ]),
    epic: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 38,
        min: 480_000,
        max: 680_000,
        step: 20_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 12,
        min: 860_000,
        max: 1_120_000,
        step: 20_000,
      }),
      Object.freeze({
        kind: "bpep",
        weight: 17,
        min: 380,
        max: 580,
        step: 40,
      }),
      Object.freeze({
        kind: "boost",
        weight: 10,
        boostId: "boost-surge",
        charges: 1,
      }),
      Object.freeze({
        kind: "skip",
        weight: 6,
        count: 1,
        duplicateEP: 175_000,
      }),
      Object.freeze({
        kind: "chest",
        weight: 5,
        chestId: "chest-s3-common",
        count: 1,
      }),
      Object.freeze({ kind: "pet", weight: 3, duplicateEP: 380_000 }),
      Object.freeze({
        kind: "season-aura",
        weight: 5,
        seasonId: "season-3",
        auraId: "pass-zero-mark",
        duplicateEP: 180_000,
      }),
      Object.freeze({
        kind: "season-aura",
        weight: 4,
        seasonId: "season-3",
        auraId: "pass-silver-thread",
        duplicateEP: 480_000,
      }),
    ]),
    anomaly: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 36,
        min: 730_000,
        max: 1_010_000,
        step: 20_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 12,
        min: 1_280_000,
        max: 1_640_000,
        step: 20_000,
      }),
      Object.freeze({
        kind: "bpep",
        weight: 16,
        min: 480,
        max: 720,
        step: 40,
      }),
      Object.freeze({
        kind: "boost",
        weight: 9,
        boostId: "boost-overdrive",
        charges: 1,
      }),
      Object.freeze({
        kind: "skip",
        weight: 6,
        count: 1,
        duplicateEP: 220_000,
      }),
      Object.freeze({
        kind: "chest",
        weight: 6,
        chestId: "chest-s3-rare",
        count: 1,
      }),
      Object.freeze({ kind: "pet", weight: 4, duplicateEP: 540_000 }),
      Object.freeze({
        kind: "season-aura",
        weight: 5,
        seasonId: "season-3",
        auraId: "pass-zero-mark",
        duplicateEP: 180_000,
      }),
      Object.freeze({
        kind: "season-aura",
        weight: 6,
        seasonId: "season-3",
        auraId: "pass-silver-thread",
        duplicateEP: 480_000,
      }),
    ]),
    mythic: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 36,
        min: 1_700_000,
        max: 2_350_000,
        step: 25_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 13,
        min: 2_850_000,
        max: 3_650_000,
        step: 50_000,
      }),
      Object.freeze({
        kind: "bpep",
        weight: 13,
        min: 640,
        max: 960,
        step: 40,
      }),
      Object.freeze({
        kind: "boost",
        weight: 8,
        boostId: "boost-overdrive",
        charges: 2,
      }),
      Object.freeze({
        kind: "skip",
        weight: 5,
        count: 1,
        duplicateEP: 230_000,
      }),
      Object.freeze({
        kind: "chest",
        weight: 7,
        chestId: "chest-s3-rare",
        count: 1,
      }),
      Object.freeze({ kind: "pet", weight: 5, duplicateEP: 980_000 }),
      Object.freeze({
        kind: "season-aura",
        weight: 5,
        seasonId: "season-3",
        auraId: "pass-zero-mark",
        duplicateEP: 230_000,
      }),
      Object.freeze({
        kind: "season-aura",
        weight: 8,
        seasonId: "season-3",
        auraId: "pass-silver-thread",
        duplicateEP: 500_000,
      }),
    ]),
    godly: Object.freeze([
      Object.freeze({
        kind: "ep",
        weight: 35,
        min: 4_800_000,
        max: 6_200_000,
        step: 50_000,
      }),
      Object.freeze({
        kind: "ep",
        variant: "cache",
        weight: 14,
        min: 7_500_000,
        max: 9_100_000,
        step: 100_000,
      }),
      Object.freeze({
        kind: "bpep",
        weight: 11,
        min: 1_050,
        max: 1_500,
        step: 50,
      }),
      Object.freeze({
        kind: "boost",
        weight: 8,
        boostId: "boost-overdrive",
        charges: 2,
      }),
      Object.freeze({
        kind: "skip",
        weight: 4,
        count: 1,
        duplicateEP: 380_000,
      }),
      Object.freeze({
        kind: "chest",
        weight: 8,
        chestId: "chest-s3-epic",
        count: 1,
      }),
      Object.freeze({ kind: "pet", weight: 6, duplicateEP: 2_500_000 }),
      Object.freeze({
        kind: "season-aura",
        weight: 4,
        seasonId: "season-3",
        auraId: "pass-zero-mark",
        duplicateEP: 360_000,
      }),
      Object.freeze({
        kind: "season-aura",
        weight: 10,
        seasonId: "season-3",
        auraId: "pass-silver-thread",
        duplicateEP: 740_000,
      }),
    ]),
  }),
});

function rewardTableForChest(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (chest?.seasonal && SEASONAL_REWARD_TABLES[chest.seasonId]) {
    return SEASONAL_REWARD_TABLES[chest.seasonId];
  }
  return CHEST_REWARD_TABLES;
}

export const REWARD_CATEGORIES = Object.freeze([
  Object.freeze({ id: "ep", label: "EP", color: "#3b82f6" }),
  Object.freeze({ id: "cache", label: "Jackpot EP", color: "#eab308" }),
  Object.freeze({ id: "bpep", label: "BPEP", color: "#ff9f1c" }),
  Object.freeze({ id: "boost", label: "Boosts", color: "#14b8a6" }),
  Object.freeze({ id: "skip", label: "Task Skips", color: "#64748b" }),
  Object.freeze({ id: "chest", label: "Bonus Chest", color: "#22c55e" }),
  Object.freeze({ id: "pet", label: "Companion", color: "#ec4899" }),
  Object.freeze({ id: "shop-aura", label: "Shop Aura", color: "#6366f1" }),
  Object.freeze({ id: "season-aura", label: "Season Aura", color: "#f97316" }),
  Object.freeze({ id: "aura", label: "Vault Aura", color: "#a855f7" }),
]);

export function rewardCategoryOf(entry) {
  if (!entry) return "ep";
  if (entry.kind === "ep" && entry.variant === "cache") return "cache";
  return entry.kind;
}

const BOOST_EV_EP = Object.freeze({
  "boost-spark": 80_000,
  "boost-surge": 125_000,
  "boost-overdrive": 180_000,
});

const SKIP_EV_EP = 75_000;
const PET_IDS = PETS.map((pet) => pet.id);
const PET_ID_SET = new Set(PET_IDS);

export const CHEST_PET_POOLS = Object.freeze({
  epic: Object.freeze(["pebble", "moth", "moss", "kit", "snail"]),
  anomaly: Object.freeze(["moss", "kit", "snail", "jelly", "bee"]),
  mythic: Object.freeze(["bee", "corvid", "owl", "turtle", "crab", "griffin"]),
  godly: Object.freeze([
    "griffin",
    "unicorn",
    "serpent",
    "axolotl",
    "dragonet",
  ]),
});
const MANIFEST_TIER_COUNT = new Map(
  manifest.tiers.map((entry) => [entry.id, entry.count]),
);

function validInt(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function tierDistributionForChest(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  if (chest.upgradable && chest.seasonId) {
    const upgDist = seasonalUpgradeDistribution();
    const probs = new Map(CHEST_REWARD_TIERS.map((t) => [t, 0]));
    for (const tier of ["common", "rare", "epic"]) {
      const weight = upgDist[tier] ?? 0;
      const targetId = seasonalChestIdForTier(chest.seasonId, tier);
      if (weight <= 0 || !targetId || targetId === chest.id) continue;
      for (const row of tierDistributionForChest(targetId)) {
        probs.set(
          row.tier,
          (probs.get(row.tier) ?? 0) + weight * row.probability,
        );
      }
    }
    return CHEST_REWARD_TIERS.map((tier) => ({
      tier,
      label: tierLabel(tier),
      count: MANIFEST_TIER_COUNT.get(tier) ?? 0,
      probability: probs.get(tier) ?? 0,
    })).filter((row) => row.probability > 0);
  }
  const eligible = CHEST_REWARD_TIERS.filter((tier) =>
    tierAtLeast(tier, chest.minTier),
  );
  const total = eligible.reduce(
    (sum, tier) => sum + (MANIFEST_TIER_COUNT.get(tier) ?? 0),
    0,
  );
  if (total <= 0) return [];
  return eligible.map((tier) => {
    const count = MANIFEST_TIER_COUNT.get(tier) ?? 0;
    return {
      tier,
      label: tierLabel(tier),
      count,
      probability: count / total,
    };
  });
}

export function expectedTierRewardEP(
  tier,
  tableMap = CHEST_REWARD_TABLES,
  seen = new Set(),
) {
  const table = tableMap[tier];
  if (!table || !table.length) return { total: 0, directEP: 0 };
  const totalWeight = table.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) return { total: 0, directEP: 0 };
  let total = 0;
  let directEP = 0;
  for (const entry of table) {
    const p = entry.weight / totalWeight;
    if (entry.kind === "ep") {
      const avg = (entry.min + entry.max) / 2;
      total += p * avg;
      directEP += p * avg;
    } else if (entry.kind === "bpep") {
      const avg = ((entry.min + entry.max) / 2) * CHEST_BPEP_FALLBACK_EP;
      total += p * avg;
    } else if (entry.kind === "boost") {
      total +=
        p * (BOOST_EV_EP[entry.boostId] ?? 55_000) * (entry.charges ?? 1);
    } else if (entry.kind === "skip") {
      total += p * SKIP_EV_EP * (entry.count ?? 1);
    } else if (entry.kind === "chest") {
      const target = chestById.get(entry.chestId);
      const count = entry.count ?? 1;
      if (target && !seen.has(target.id)) {
        const nextSeen = new Set(seen);
        nextSeen.add(target.id);
        const nested = expectedChestValue(target, nextSeen).expectedEP;
        total += p * nested * count;
      } else if (target) {
        total +=
          p * (target.referenceValue || target.price || 165_000) * 0.58 * count;
      }
    } else if (
      entry.kind === "pet" ||
      entry.kind === "aura" ||
      entry.kind === "shop-aura" ||
      entry.kind === "season-aura"
    ) {
      total += p * entry.duplicateEP;
      directEP += p * entry.duplicateEP;
    }
  }
  return { total, directEP };
}

export function expectedChestValue(chestOrId, seen = new Set()) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) {
    return {
      price: 0,
      referenceValue: 0,
      expectedEP: 0,
      directEP: 0,
      ratio: 0,
      directRatio: 0,
    };
  }
  const tableMap = rewardTableForChest(chest);
  const nextSeen = new Set(seen);
  nextSeen.add(chest.id);
  if (chest.upgradable && chest.seasonId) {
    const upgDist = seasonalUpgradeDistribution();
    let expectedEP = 0;
    let directEP = 0;
    for (const tier of ["common", "rare", "epic"]) {
      const targetId = seasonalChestIdForTier(chest.seasonId, tier);
      if (targetId && !nextSeen.has(targetId)) {
        const sub = expectedChestValue(targetId, nextSeen);
        expectedEP += (upgDist[tier] ?? 0) * sub.expectedEP;
        directEP += (upgDist[tier] ?? 0) * sub.directEP;
      }
    }
    const basis = chest.price > 0 ? chest.price : chest.referenceValue || 1;
    return {
      price: chest.price,
      referenceValue: chest.referenceValue || chest.price,
      expectedEP,
      directEP,
      ratio: expectedEP / basis,
      directRatio: directEP / basis,
    };
  }
  const dist = tierDistributionForChest(chest);
  let expectedEP = 0;
  let directEP = 0;
  for (const row of dist) {
    const tierEv = expectedTierRewardEP(row.tier, tableMap, nextSeen);
    expectedEP += row.probability * tierEv.total;
    directEP += row.probability * tierEv.directEP;
  }
  const basis = chest.price > 0 ? chest.price : chest.referenceValue || 1;
  return {
    price: chest.price,
    referenceValue: chest.referenceValue || chest.price,
    expectedEP,
    directEP,
    ratio: expectedEP / basis,
    directRatio: directEP / basis,
  };
}

export function chestRewardMix(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  const tableMap = rewardTableForChest(chest);
  const dist = tierDistributionForChest(chest);
  const totals = new Map(REWARD_CATEGORIES.map((cat) => [cat.id, 0]));
  for (const row of dist) {
    const table = tableMap[row.tier] ?? [];
    const totalWeight = table.reduce((sum, entry) => sum + entry.weight, 0);
    if (totalWeight <= 0) continue;
    for (const entry of table) {
      const cat = rewardCategoryOf(entry);
      totals.set(
        cat,
        (totals.get(cat) ?? 0) + row.probability * (entry.weight / totalWeight),
      );
    }
  }
  return REWARD_CATEGORIES.map((cat) => ({
    ...cat,
    probability: totals.get(cat.id) ?? 0,
  })).filter((entry) => entry.probability > 0);
}

export function chestReachableAuras(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  if (chest.seasonal) {
    return seasonAurasForSeason(chest.seasonId);
  }
  return CHEST_AURAS.filter((aura) => tierAtLeast(aura.minTier, chest.minTier));
}

export function chestAuraOdds(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  const tableMap = rewardTableForChest(chest);
  const dist = tierDistributionForChest(chest);
  const map = new Map();
  for (const row of dist) {
    const table = tableMap[row.tier] ?? [];
    const totalWeight = table.reduce((sum, entry) => sum + entry.weight, 0);
    if (totalWeight <= 0) continue;
    for (const entry of table) {
      if (entry.kind !== "aura" && entry.kind !== "season-aura") continue;
      const p = row.probability * (entry.weight / totalWeight);
      map.set(entry.auraId, (map.get(entry.auraId) ?? 0) + p);
    }
  }
  const source = chest.seasonal
    ? seasonAurasForSeason(chest.seasonId)
    : CHEST_AURAS;
  return source
    .filter((aura) => map.has(aura.id))
    .map((aura) => ({
      ...aura,
      probability: map.get(aura.id) ?? 0,
    }));
}

function pickWeighted(table, cryptoProvider) {
  const total = table.reduce((sum, entry) => sum + entry.weight, 0);
  let target = randomUnit(cryptoProvider) * total;
  for (const entry of table) {
    target -= entry.weight;
    if (target <= 0) return entry;
  }
  return table.at(-1);
}

function pickStepped(min, max, step, cryptoProvider) {
  const steps = Math.floor((max - min) / step) + 1;
  if (steps <= 1) return min;
  return min + randomInt(steps, cryptoProvider) * step;
}

function pickPetId(ownedPets, cryptoProvider, tier = null) {
  const candidates =
    tier && CHEST_PET_POOLS[tier]?.length
      ? CHEST_PET_POOLS[tier].filter((id) => PET_ID_SET.has(id))
      : PET_IDS;
  const basePool = candidates.length ? candidates : PET_IDS;
  const ownedSet = new Set(Array.isArray(ownedPets) ? ownedPets : []);
  const unowned = basePool.filter((id) => !ownedSet.has(id));
  const pool = unowned.length ? unowned : basePool;
  return pool[randomInt(pool.length, cryptoProvider)];
}

function pickShopAuraId(poolTier, ownedIds, cryptoProvider) {
  const ids = SHOP_AURA_POOLS[poolTier] ?? [];
  if (!ids.length) return SHOP_AURA_CATALOG[0].id;
  const ownedSet = new Set(Array.isArray(ownedIds) ? ownedIds : []);
  const unowned = ids.filter((id) => !ownedSet.has(id));
  const pool = unowned.length ? unowned : ids;
  return pool[randomInt(pool.length, cryptoProvider)];
}

function resolveRewardEntry(
  entry,
  { owned = [], pets = [], passActive = true, tier = null, cryptoProvider },
) {
  if (entry.kind === "ep") {
    return {
      kind: "ep",
      ep: pickStepped(entry.min, entry.max, entry.step, cryptoProvider),
      ...(entry.variant === "cache" ? { variant: "cache" } : {}),
    };
  }
  if (entry.kind === "bpep") {
    const bpep = pickStepped(entry.min, entry.max, entry.step, cryptoProvider);
    if (!passActive) {
      return { kind: "ep", ep: bpep * CHEST_BPEP_FALLBACK_EP, fromBpep: true };
    }
    return { kind: "bpep", bpep };
  }
  if (entry.kind === "boost") {
    return {
      kind: "boost",
      boostId: entry.boostId,
      charges: entry.charges,
    };
  }
  if (entry.kind === "skip") {
    return {
      kind: "skip",
      count: entry.count ?? 1,
      duplicateEP: entry.duplicateEP,
    };
  }
  if (entry.kind === "chest") {
    return {
      kind: "chest",
      chestId: entry.chestId,
      count: entry.count ?? 1,
    };
  }
  if (entry.kind === "pet") {
    return {
      kind: "pet",
      petId: pickPetId(pets, cryptoProvider, tier),
      duplicateEP: entry.duplicateEP,
    };
  }
  if (entry.kind === "shop-aura") {
    return {
      kind: "shop-aura",
      poolTier: entry.poolTier,
      auraId: pickShopAuraId(entry.poolTier, owned, cryptoProvider),
      duplicateEP: entry.duplicateEP,
    };
  }
  if (entry.kind === "season-aura") {
    return {
      kind: "season-aura",
      seasonId: entry.seasonId,
      auraId: entry.auraId,
      duplicateEP: entry.duplicateEP,
    };
  }
  if (entry.kind === "aura") {
    return {
      kind: "aura",
      auraId: entry.auraId,
      duplicateEP: entry.duplicateEP,
    };
  }
  throw new Error("Unsupported chest reward entry.");
}

export const CHEST_AURA_SOFT_MULT = 1.65;

export const CHEST_PITY_THRESHOLDS = Object.freeze({
  shop: Object.freeze({
    special: 6,
    aura: 20,
    auraSoftStart: 13,
  }),
  seasonal: Object.freeze({
    special: 5,
    aura: 14,
    auraSoftStart: 9,
  }),
});

export function emptyChestPity() {
  return {
    shop: { special: 0, aura: 0 },
    seasonal: { special: 0, aura: 0 },
  };
}

export function chestPityPool(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  return chest?.seasonal ? "seasonal" : "shop";
}

function isAuraLikeKind(kind) {
  return (
    kind === "aura" ||
    kind === "shop-aura" ||
    kind === "season-aura" ||
    kind === "pet"
  );
}

function isSpecialLikeKind(kind) {
  return kind !== "ep";
}

export function advanceChestPity(pity, chestOrId, rewardKind) {
  const base = emptyChestPity();
  const next = {
    shop: {
      special: validInt(pity?.shop?.special)
        ? pity.shop.special
        : base.shop.special,
      aura: validInt(pity?.shop?.aura) ? pity.shop.aura : base.shop.aura,
    },
    seasonal: {
      special: validInt(pity?.seasonal?.special)
        ? pity.seasonal.special
        : base.seasonal.special,
      aura: validInt(pity?.seasonal?.aura)
        ? pity.seasonal.aura
        : base.seasonal.aura,
    },
  };
  const pool = chestPityPool(chestOrId);
  const limits = CHEST_PITY_THRESHOLDS[pool];
  const bucket = next[pool];
  bucket.special = isSpecialLikeKind(rewardKind)
    ? 0
    : Math.min(bucket.special + 1, limits.special);
  bucket.aura = isAuraLikeKind(rewardKind)
    ? 0
    : Math.min(bucket.aura + 1, limits.aura);
  return next;
}

export function pitySummaryForPool(chestsStats, pool = "shop") {
  const key = pool === "seasonal" ? "seasonal" : "shop";
  const limits = CHEST_PITY_THRESHOLDS[key];
  const current = chestsStats?.pity?.[key] ?? { special: 0, aura: 0 };
  const special = Math.min(
    validInt(current.special) ? current.special : 0,
    limits.special,
  );
  const aura = Math.min(validInt(current.aura) ? current.aura : 0, limits.aura);
  return {
    pool: key,
    special,
    specialMax: limits.special,
    specialReady: special + 1 >= limits.special,
    aura,
    auraMax: limits.aura,
    auraSoft: aura + 1 >= limits.auraSoftStart,
    auraReady: aura + 1 >= limits.aura,
  };
}

export function buildChestDraw(
  chestId,
  rawRoll,
  {
    owned = [],
    pets = [],
    passActive = true,
    pity = null,
    cryptoProvider,
  } = {},
) {
  const chest = chestById.get(chestId);
  if (!chest) throw new Error("Choose a valid chest.");
  const draw = Array.isArray(rawRoll) ? rawRoll[0] : rawRoll;
  if (
    !draw ||
    typeof draw !== "object" ||
    !Number.isInteger(draw.number) ||
    draw.number < 0 ||
    draw.number > 1_000_000 ||
    !tierAtLeast(draw.tier, chest.minTier)
  ) {
    throw new Error("Chest roll does not match the chest minimum rarity.");
  }
  const tableMap = rewardTableForChest(chest);
  const table = tableMap[draw.tier];
  if (!table || !table.length) {
    throw new Error("No chest reward table for this rarity.");
  }
  const pool = chestPityPool(chest);
  const limits = CHEST_PITY_THRESHOLDS[pool];
  const bucket = pity?.[pool] ?? null;
  const auraCount = validInt(bucket?.aura) ? bucket.aura : 0;
  const specialCount = validInt(bucket?.special) ? bucket.special : 0;
  const auraEntries = table.filter((entry) => isAuraLikeKind(entry.kind));
  const specialEntries = table.filter((entry) => isSpecialLikeKind(entry.kind));

  let picked = null;
  let pityTriggered = null;
  if (bucket && auraCount + 1 >= limits.aura && auraEntries.length > 0) {
    picked = pickWeighted(auraEntries, cryptoProvider);
    pityTriggered = "aura";
  } else if (
    bucket &&
    specialCount + 1 >= limits.special &&
    specialEntries.length > 0
  ) {
    picked = pickWeighted(specialEntries, cryptoProvider);
    pityTriggered = "special";
  } else if (
    bucket &&
    auraCount + 1 >= limits.auraSoftStart &&
    auraEntries.length > 0
  ) {
    const boostedTable = table.map((entry) =>
      isAuraLikeKind(entry.kind)
        ? { ...entry, weight: entry.weight * CHEST_AURA_SOFT_MULT }
        : entry,
    );
    picked = pickWeighted(boostedTable, cryptoProvider);
  } else {
    picked = pickWeighted(table, cryptoProvider);
  }
  const reward = resolveRewardEntry(picked, {
    owned,
    pets,
    passActive,
    tier: draw.tier,
    cryptoProvider,
  });
  return {
    number: draw.number,
    tier: draw.tier,
    digits: numberToChestDigits(draw.number),
    reward,
    pityTriggered,
  };
}

function validRewardAgainstTable(table, reward) {
  if (!Array.isArray(table) || !table.length) return false;
  if (!reward || typeof reward !== "object" || Array.isArray(reward))
    return false;
  if (reward.kind === "ep") {
    if (!validInt(reward.ep) || reward.ep <= 0) return false;
    if (reward.fromBpep) {
      return table.some(
        (entry) =>
          entry.kind === "bpep" &&
          reward.ep >= entry.min * CHEST_BPEP_FALLBACK_EP &&
          reward.ep <= entry.max * CHEST_BPEP_FALLBACK_EP &&
          (reward.ep - entry.min * CHEST_BPEP_FALLBACK_EP) %
            (entry.step * CHEST_BPEP_FALLBACK_EP) ===
            0,
      );
    }
    return table.some((entry) => {
      if (entry.kind !== "ep") return false;
      const entryCache = entry.variant === "cache";
      const rewardCache = reward.variant === "cache";
      if (entryCache !== rewardCache) return false;
      return (
        reward.ep >= entry.min &&
        reward.ep <= entry.max &&
        (reward.ep - entry.min) % entry.step === 0
      );
    });
  }
  if (reward.kind === "bpep") {
    return (
      validInt(reward.bpep) &&
      table.some(
        (entry) =>
          entry.kind === "bpep" &&
          reward.bpep >= entry.min &&
          reward.bpep <= entry.max &&
          (reward.bpep - entry.min) % entry.step === 0,
      )
    );
  }
  if (reward.kind === "boost") {
    return table.some(
      (entry) =>
        entry.kind === "boost" &&
        entry.boostId === reward.boostId &&
        entry.charges === reward.charges,
    );
  }
  if (reward.kind === "skip") {
    return table.some(
      (entry) =>
        entry.kind === "skip" &&
        (entry.count ?? 1) === (reward.count ?? 1) &&
        entry.duplicateEP === reward.duplicateEP,
    );
  }
  if (reward.kind === "chest") {
    return table.some(
      (entry) =>
        entry.kind === "chest" &&
        entry.chestId === reward.chestId &&
        (entry.count ?? 1) === (reward.count ?? 1),
    );
  }
  if (reward.kind === "pet") {
    return (
      PET_ID_SET.has(reward.petId) &&
      table.some(
        (entry) =>
          entry.kind === "pet" && entry.duplicateEP === reward.duplicateEP,
      )
    );
  }
  if (reward.kind === "shop-aura") {
    const aura = shopAuraById.get(reward.auraId);
    if (!aura) return false;
    return table.some(
      (entry) =>
        entry.kind === "shop-aura" &&
        entry.poolTier === aura.poolTier &&
        entry.duplicateEP === reward.duplicateEP,
    );
  }
  if (reward.kind === "season-aura") {
    const aura = seasonAuraById.get(reward.auraId);
    if (!aura) return false;
    return table.some(
      (entry) =>
        entry.kind === "season-aura" &&
        entry.seasonId === aura.seasonId &&
        entry.auraId === reward.auraId &&
        entry.duplicateEP === reward.duplicateEP,
    );
  }
  if (reward.kind === "aura") {
    return (
      chestAuraById.has(reward.auraId) &&
      table.some(
        (entry) =>
          entry.kind === "aura" &&
          entry.auraId === reward.auraId &&
          entry.duplicateEP === reward.duplicateEP,
      )
    );
  }
  return false;
}

export function validRewardForChest(chestOrId, tier, reward) {
  const tableMap = rewardTableForChest(chestOrId);
  return validRewardAgainstTable(tableMap[tier], reward);
}

export function validRewardForTier(tier, reward) {
  return validRewardAgainstTable(CHEST_REWARD_TABLES[tier], reward);
}

export function emptyChestStats() {
  return {
    opened: 0,
    spent: 0,
    byTier: { common: 0, rare: 0, epic: 0, mythic: 0, godly: 0 },
    banked: {},
    pity: emptyChestPity(),
  };
}

export function parseChestStats(value) {
  const base = emptyChestStats();
  if (value == null) return { chests: base, repaired: false };
  if (typeof value !== "object" || Array.isArray(value)) {
    return { chests: base, repaired: true };
  }
  let repaired = false;
  const opened = validInt(value.opened) ? value.opened : 0;
  if (value.opened !== undefined && opened !== value.opened) repaired = true;
  const spent = validInt(value.spent) ? value.spent : 0;
  if (value.spent !== undefined && spent !== value.spent) repaired = true;
  const byTier = { ...base.byTier };
  if (
    value.byTier &&
    typeof value.byTier === "object" &&
    !Array.isArray(value.byTier)
  ) {
    for (const key of Object.keys(byTier)) {
      const raw = value.byTier[key];
      if (raw === undefined) continue;
      if (validInt(raw)) byTier[key] = raw;
      else repaired = true;
    }
  } else if (value.byTier !== undefined) {
    repaired = true;
  }
  const banked = {};
  if (
    value.banked &&
    typeof value.banked === "object" &&
    !Array.isArray(value.banked)
  ) {
    for (const [id, raw] of Object.entries(value.banked)) {
      if (!chestById.has(id)) {
        repaired = true;
        continue;
      }
      if (validInt(raw) && raw > 0) banked[id] = Math.min(raw, 9999);
      else if (raw !== 0) repaired = true;
    }
  } else if (value.banked !== undefined) {
    repaired = true;
  }
  const pity = emptyChestPity();
  if (
    value.pity &&
    typeof value.pity === "object" &&
    !Array.isArray(value.pity)
  ) {
    for (const pool of ["shop", "seasonal"]) {
      const rawPool = value.pity[pool];
      if (rawPool === undefined) continue;
      if (!rawPool || typeof rawPool !== "object" || Array.isArray(rawPool)) {
        repaired = true;
        continue;
      }
      const limits = CHEST_PITY_THRESHOLDS[pool];
      if (rawPool.special !== undefined) {
        if (validInt(rawPool.special)) {
          pity[pool].special = Math.min(rawPool.special, limits.special);
        } else {
          repaired = true;
        }
      }
      if (rawPool.aura !== undefined) {
        if (validInt(rawPool.aura)) {
          pity[pool].aura = Math.min(rawPool.aura, limits.aura);
        } else {
          repaired = true;
        }
      }
    }
  } else if (value.pity !== undefined) {
    repaired = true;
  }
  return { chests: { opened, spent, byTier, banked, pity }, repaired };
}

export function bankedChestCount(stats, chestId) {
  const raw = stats?.banked?.[chestId];
  return validInt(raw) ? raw : 0;
}

export function totalBankedChests(stats, list = ALL_CHESTS) {
  return list.reduce(
    (sum, chest) => sum + bankedChestCount(stats, chest.id),
    0,
  );
}

export function addBankedChests(stats, chestId, count = 1) {
  if (!chestById.has(chestId) || !Number.isInteger(count) || count <= 0) {
    return stats ?? emptyChestStats();
  }
  const base = stats ?? emptyChestStats();
  const next = Math.min(9999, bankedChestCount(base, chestId) + count);
  return {
    ...base,
    banked: { ...(base.banked ?? {}), [chestId]: next },
  };
}

export function consumeBankedChest(stats, chestId) {
  const base = stats ?? emptyChestStats();
  const current = bankedChestCount(base, chestId);
  if (current <= 0) return base;
  const banked = { ...(base.banked ?? {}) };
  if (current === 1) delete banked[chestId];
  else banked[chestId] = current - 1;
  return { ...base, banked };
}

function parseGranted(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (value.kind === "ep") {
    if (!validInt(value.ep)) return null;
    const duplicateOf =
      typeof value.duplicateOf === "string" &&
      value.duplicateOf.length > 0 &&
      value.duplicateOf.length <= 80
        ? value.duplicateOf
        : undefined;
    return {
      kind: "ep",
      ep: value.ep,
      ...(value.variant === "cache" ? { variant: "cache" } : {}),
      ...(duplicateOf ? { duplicateOf } : {}),
    };
  }
  if (value.kind === "bpep") {
    if (!validInt(value.bpep)) return null;
    const overflowChestId =
      typeof value.overflowChestId === "string" &&
      chestById.has(value.overflowChestId)
        ? value.overflowChestId
        : undefined;
    return {
      kind: "bpep",
      bpep: value.bpep,
      ...(validInt(value.overflowEP) && value.overflowEP > 0
        ? { overflowEP: value.overflowEP }
        : {}),
      ...(validInt(value.overflowChests) && value.overflowChests > 0
        ? { overflowChests: value.overflowChests }
        : {}),
      ...(overflowChestId ? { overflowChestId } : {}),
    };
  }
  if (value.kind === "boost") {
    if (
      typeof value.boostId !== "string" ||
      typeof value.name !== "string" ||
      value.name.length > 80 ||
      !validInt(value.charges) ||
      value.charges < 1
    ) {
      return null;
    }
    return {
      kind: "boost",
      boostId: value.boostId,
      name: value.name,
      charges: value.charges,
    };
  }
  if (value.kind === "skip") {
    if (!validInt(value.count) || value.count < 1 || value.count > 10)
      return null;
    return { kind: "skip", count: value.count };
  }
  if (value.kind === "chest") {
    const chest = chestById.get(value.chestId);
    if (!chest || !validInt(value.count) || value.count < 1 || value.count > 10)
      return null;
    return {
      kind: "chest",
      chestId: chest.id,
      name:
        typeof value.name === "string" &&
        value.name.length > 0 &&
        value.name.length <= 80
          ? value.name
          : chest.name,
      count: value.count,
    };
  }
  if (value.kind === "pet") {
    if (
      !PET_ID_SET.has(value.petId) ||
      typeof value.name !== "string" ||
      value.name.length > 80
    ) {
      return null;
    }
    return { kind: "pet", petId: value.petId, name: value.name };
  }
  if (value.kind === "shop-aura") {
    const aura = shopAuraById.get(value.auraId);
    if (!aura) return null;
    return {
      kind: "shop-aura",
      auraId: aura.id,
      name:
        typeof value.name === "string" &&
        value.name.length > 0 &&
        value.name.length <= 80
          ? value.name
          : aura.name,
    };
  }
  if (value.kind === "season-aura") {
    const aura = seasonAuraById.get(value.auraId);
    if (!aura) return null;
    return {
      kind: "season-aura",
      seasonId: aura.seasonId,
      auraId: aura.id,
      name:
        typeof value.name === "string" &&
        value.name.length > 0 &&
        value.name.length <= 80
          ? value.name
          : aura.name,
    };
  }
  if (value.kind === "aura") {
    const aura = chestAuraById.get(value.auraId);
    if (!aura) return null;
    return {
      kind: "aura",
      auraId: aura.id,
      name:
        typeof value.name === "string" &&
        value.name.length > 0 &&
        value.name.length <= 80
          ? value.name
          : aura.name,
    };
  }
  return null;
}

export function pendingChestRevealedCount(pending) {
  if (!pending || typeof pending !== "object") return 0;
  if (Array.isArray(pending.revealed)) {
    return pending.revealed.filter(Boolean).length;
  }
  if (Array.isArray(pending.slots)) {
    return pending.slots.filter((slot) => slot?.revealed).length;
  }
  return 0;
}

export function isPendingChestUnlocked(pending) {
  return (
    Boolean(pending) &&
    Array.isArray(pending.revealed) &&
    pending.revealed.length === CHEST_DIGIT_COUNT &&
    pending.revealed.every(Boolean) &&
    Boolean(pending.granted)
  );
}

function migrateLegacyPendingSlots(value, chest) {
  if (!Array.isArray(value.slots) || value.slots.length === 0) return null;
  const best = value.slots.reduce((pick, slot) => {
    if (!slot || typeof slot !== "object") return pick;
    if (!pick) return slot;
    return tierRank(slot.tier) > tierRank(pick.tier) ? slot : pick;
  }, null);
  if (
    !best ||
    !Number.isInteger(best.number) ||
    best.number < 0 ||
    best.number > 1_000_000 ||
    !tierAtLeast(best.tier, chest.minTier)
  ) {
    return null;
  }
  const table = rewardTableForChest(chest)[best.tier];
  const fallbackEntry = table?.[0];
  const reward = validRewardForChest(chest, best.tier, best.reward)
    ? best.reward
    : { kind: "ep", ep: fallbackEntry?.min ?? 50_000 };
  const allRevealed = value.slots.every((slot) => slot?.revealed);
  const revealed = Array.from({ length: CHEST_DIGIT_COUNT }, (_, i) =>
    allRevealed ? true : Boolean(value.slots[i]?.revealed),
  );
  const granted = allRevealed
    ? (parseGranted(best.granted) ?? { kind: "ep", ep: reward.ep ?? 0 })
    : null;
  return {
    id: value.id,
    chestId: chest.id,
    price: value.price,
    openedAt: value.openedAt,
    number: best.number,
    tier: best.tier,
    digits: numberToChestDigits(best.number),
    revealed,
    reward,
    granted,
  };
}

export function parsePendingChest(value) {
  if (value == null) return { pendingChest: null, repaired: false };
  if (typeof value !== "object" || Array.isArray(value)) {
    return { pendingChest: null, repaired: true };
  }
  const chest = chestById.get(value.chestId);
  if (
    !chest ||
    typeof value.id !== "string" ||
    !value.id ||
    value.id.length > 100 ||
    !validInt(value.price) ||
    !validInt(value.openedAt)
  ) {
    return { pendingChest: null, repaired: true };
  }

  if (Array.isArray(value.slots) && !Array.isArray(value.digits)) {
    const migrated = migrateLegacyPendingSlots(value, chest);
    return { pendingChest: migrated, repaired: true };
  }

  if (
    !Number.isInteger(value.number) ||
    value.number < 0 ||
    value.number > 1_000_000 ||
    !tierAtLeast(value.tier, chest.minTier) ||
    !Array.isArray(value.digits) ||
    value.digits.length !== CHEST_DIGIT_COUNT ||
    chestDigitsToNumber(value.digits) !== value.number ||
    !Array.isArray(value.revealed) ||
    value.revealed.length !== CHEST_DIGIT_COUNT ||
    !value.revealed.every((flag) => typeof flag === "boolean") ||
    !validRewardForChest(chest, value.tier, value.reward)
  ) {
    return { pendingChest: null, repaired: true };
  }

  const allRevealed = value.revealed.every(Boolean);
  let granted = null;
  if (allRevealed) {
    granted = parseGranted(value.granted);
    if (!granted) return { pendingChest: null, repaired: true };
  } else if (value.granted != null) {
    return { pendingChest: null, repaired: true };
  }

  const pityTriggered =
    value.pityTriggered === "aura" || value.pityTriggered === "special"
      ? value.pityTriggered
      : null;

  return {
    pendingChest: {
      id: value.id,
      chestId: chest.id,
      price: value.price,
      openedAt: value.openedAt,
      number: value.number,
      tier: value.tier,
      digits: [...value.digits],
      revealed: [...value.revealed],
      reward: value.reward,
      granted,
      ...(pityTriggered ? { pityTriggered } : {}),
    },
    repaired: false,
  };
}

export function parseChestHistoryEntry(raw, base) {
  const chest = chestById.get(raw.chestId);
  if (!chest || !validInt(raw.price)) return null;

  if (Number.isInteger(raw.number) && raw.granted != null) {
    if (
      raw.number < 0 ||
      raw.number > 1_000_000 ||
      typeof raw.tier !== "string" ||
      !TIER_RANK.has(raw.tier)
    ) {
      return null;
    }
    const granted = parseGranted(raw.granted);
    if (!granted) return null;
    return {
      ...base,
      chestId: chest.id,
      price: raw.price,
      totalEP: validInt(raw.totalEP)
        ? raw.totalEP
        : granted.kind === "ep"
          ? granted.ep
          : granted.kind === "bpep"
            ? (granted.overflowEP ?? 0)
            : 0,
      number: raw.number,
      tier: raw.tier,
      granted,
    };
  }

  if (Array.isArray(raw.slots) && raw.slots.length === CHEST_DIGIT_COUNT) {
    const slots = [];
    for (const item of raw.slots) {
      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item) ||
        !Number.isInteger(item.number) ||
        item.number < 0 ||
        item.number > 1_000_000 ||
        typeof item.tier !== "string"
      ) {
        return null;
      }
      const granted = parseGranted(item.granted);
      if (!granted) return null;
      slots.push({ number: item.number, tier: item.tier, granted });
    }
    return {
      ...base,
      chestId: chest.id,
      price: raw.price,
      totalEP: validInt(raw.totalEP) ? raw.totalEP : 0,
      slots,
    };
  }

  return null;
}

export function chestHistorySummary(source) {
  const items = Array.isArray(source)
    ? source
    : source && typeof source === "object"
      ? Array.isArray(source.slots)
        ? source.slots
        : source.granted
          ? [
              {
                number: source.number,
                tier: source.tier,
                granted: source.granted,
              },
            ]
          : []
      : [];

  let totalEP = 0;
  let totalBPEP = 0;
  let boosts = 0;
  let skips = 0;
  let bonusChests = [];
  const auras = [];
  const pets = [];
  let bestTier = "common";
  let bestNumber = 0;
  let hasBest = false;

  for (const row of items) {
    if (!row) continue;
    if (
      !hasBest ||
      tierRank(row.tier) > tierRank(bestTier) ||
      (tierRank(row.tier) === tierRank(bestTier) &&
        (row.number ?? 0) > bestNumber)
    ) {
      bestTier = row.tier ?? "common";
      bestNumber = row.number ?? 0;
      hasBest = true;
    }
    const item = row.granted;
    if (!item) continue;
    if (item.kind === "ep") totalEP += item.ep;
    else if (item.kind === "bpep") {
      totalBPEP += item.bpep;
      if (item.overflowEP) totalEP += item.overflowEP;
      if (item.overflowChests) {
        const label =
          chestById.get(item.overflowChestId)?.name ?? "Season 3 Chest";
        for (let i = 0; i < item.overflowChests; i += 1)
          bonusChests.push(label);
      }
    } else if (item.kind === "boost") boosts += item.charges;
    else if (item.kind === "skip") skips += item.count ?? 1;
    else if (item.kind === "chest") {
      const count = item.count ?? 1;
      for (let i = 0; i < count; i += 1) {
        bonusChests.push(
          item.name ?? chestById.get(item.chestId)?.name ?? "Chest",
        );
      }
    } else if (
      item.kind === "aura" ||
      item.kind === "shop-aura" ||
      item.kind === "season-aura"
    ) {
      auras.push(item.name);
    } else if (item.kind === "pet") {
      pets.push(item.name);
    }
  }

  return {
    totalEP,
    totalBPEP,
    boosts,
    skips,
    bonusChests,
    auras,
    pets,
    bestTier,
    bestNumber,
  };
}

export function describeGrantedReward(
  item,
  formatEP = (value) => value.toLocaleString("en-US"),
) {
  if (!item) return { label: "Reward", detail: "" };
  if (item.kind === "ep") {
    if (item.duplicateOf) {
      return {
        label: `+${formatEP(item.ep)} EP`,
        detail: `Already owned: ${item.duplicateOf}`,
      };
    }
    if (item.variant === "cache") {
      return {
        label: `+${formatEP(item.ep)} EP`,
        detail: "Jackpot EP payout · added to balance",
      };
    }
    return { label: `+${formatEP(item.ep)} EP`, detail: "Added to balance" };
  }
  if (item.kind === "bpep") {
    const extra = [];
    if (item.overflowEP)
      extra.push(`+${formatEP(item.overflowEP)} EP overflow`);
    if (item.overflowChests) {
      const name =
        chestById.get(item.overflowChestId)?.name ??
        "Upgradable Season 3 Chest";
      extra.push(
        item.overflowChests === 1
          ? `+1 ${name}`
          : `+${item.overflowChests} ${name}s`,
      );
    }
    return {
      label: `+${item.bpep.toLocaleString("en-US")} BPEP`,
      detail: extra.length ? extra.join(" · ") : "Battle Pass progress",
    };
  }
  if (item.kind === "boost") {
    const qty = item.charges === 1 ? "1 charge" : `${item.charges} charges`;
    return { label: item.name, detail: `${qty} banked` };
  }
  if (item.kind === "skip") {
    const count = item.count ?? 1;
    return {
      label: count === 1 ? "1 Task Skip" : `${count} Task Skips`,
      detail: "Ready in Tasks",
    };
  }
  if (item.kind === "chest") {
    const count = item.count ?? 1;
    const target = chestById.get(item.chestId);
    const name = item.name ?? target?.name ?? "Chest";
    return {
      label: count === 1 ? name : `${count}× ${name}`,
      detail: target?.seasonal ? "Free pass chest banked" : "Free chest banked",
    };
  }
  if (item.kind === "pet") {
    return { label: item.name, detail: "New companion unlocked" };
  }
  if (item.kind === "shop-aura") {
    return { label: item.name, detail: "Shop aura unlocked" };
  }
  if (item.kind === "season-aura") {
    return { label: item.name, detail: "Season 3 aura unlocked" };
  }
  if (item.kind === "aura") {
    return { label: item.name, detail: "Vault aura unlocked" };
  }
  return { label: "Reward", detail: "" };
}

export const CHEST_UPGRADE_CLICKS = 4;

export const SEASONAL_UPGRADE_TIERS = Object.freeze(["common", "rare", "epic"]);

export const SEASONAL_CHEST_UPGRADE_CHANCES = Object.freeze({
  commonToRare: 0.24,
  rareToEpic: 0.22,
});

export function seasonalUpgradeDistribution(clicks = CHEST_UPGRADE_CLICKS) {
  let dist = { common: 1, rare: 0, epic: 0 };
  const pCR = SEASONAL_CHEST_UPGRADE_CHANCES.commonToRare;
  const pRE = SEASONAL_CHEST_UPGRADE_CHANCES.rareToEpic;
  for (let i = 0; i < clicks; i += 1) {
    dist = {
      common: dist.common * (1 - pCR),
      rare: dist.common * pCR + dist.rare * (1 - pRE),
      epic: dist.rare * pRE + dist.epic,
    };
  }
  return dist;
}

export function seasonalChestIdForTier(seasonId, tier) {
  const seasonal = seasonalChestsForSeason(seasonId);
  const match = seasonal.find((entry) => entry.tier === tier);
  return match?.id ?? seasonal[0]?.id ?? null;
}

export function buildChestUpgrade(
  seasonId,
  {
    id = null,
    level = null,
    track = null,
    startedAt = Date.now(),
    source = "pass",
    cryptoProvider,
  } = {},
) {
  const baseChestId = seasonalChestIdForTier(seasonId, "common");
  if (!baseChestId) throw new Error("No seasonal chests for this season.");
  let tier = "common";
  const steps = [];
  for (let i = 0; i < CHEST_UPGRADE_CLICKS; i += 1) {
    const roll = randomUnit(cryptoProvider);
    if (
      tier === "common" &&
      roll < SEASONAL_CHEST_UPGRADE_CHANCES.commonToRare
    ) {
      tier = "rare";
    } else if (
      tier === "rare" &&
      roll < SEASONAL_CHEST_UPGRADE_CHANCES.rareToEpic
    ) {
      tier = "epic";
    }
    steps.push(tier);
  }
  const finalTier = steps.at(-1) ?? "common";
  const finalChestId =
    seasonalChestIdForTier(seasonId, finalTier) ?? baseChestId;
  return {
    id:
      typeof id === "string" && id
        ? id
        : `cupg-${startedAt}-${Math.floor(randomUnit(cryptoProvider) * 1e6)}`,
    seasonId,
    source: source === "overflow" ? "overflow" : "pass",
    level: Number.isInteger(level) && level > 0 ? level : null,
    track: track === "free" || track === "premium" ? track : null,
    baseChestId,
    steps,
    clicks: 0,
    finalTier,
    finalChestId,
    startedAt: validInt(startedAt) ? startedAt : 0,
  };
}

export function parsePendingChestUpgrade(value) {
  if (value == null) return { pendingChestUpgrade: null, repaired: false };
  if (typeof value !== "object" || Array.isArray(value)) {
    return { pendingChestUpgrade: null, repaired: true };
  }
  if (
    typeof value.id !== "string" ||
    !value.id ||
    value.id.length > 100 ||
    typeof value.seasonId !== "string" ||
    !SEASONAL_CHESTS_BY_SEASON[value.seasonId] ||
    !validInt(value.startedAt) ||
    !Number.isInteger(value.clicks) ||
    value.clicks < 0 ||
    value.clicks > CHEST_UPGRADE_CLICKS ||
    !Array.isArray(value.steps) ||
    value.steps.length !== CHEST_UPGRADE_CLICKS
  ) {
    return { pendingChestUpgrade: null, repaired: true };
  }
  let prevRank = 0;
  for (const step of value.steps) {
    const rank = SEASONAL_UPGRADE_TIERS.indexOf(step);
    if (rank < 0 || rank < prevRank) {
      return { pendingChestUpgrade: null, repaired: true };
    }
    prevRank = rank;
  }
  const finalTier = value.steps.at(-1);
  const baseChestId = seasonalChestIdForTier(value.seasonId, "common");
  const finalChestId = seasonalChestIdForTier(value.seasonId, finalTier);
  if (
    !baseChestId ||
    !finalChestId ||
    value.finalTier !== finalTier ||
    value.finalChestId !== finalChestId ||
    value.baseChestId !== baseChestId
  ) {
    return { pendingChestUpgrade: null, repaired: true };
  }
  return {
    pendingChestUpgrade: {
      id: value.id,
      seasonId: value.seasonId,
      source: value.source === "overflow" ? "overflow" : "pass",
      level:
        Number.isInteger(value.level) && value.level > 0 ? value.level : null,
      track:
        value.track === "free" || value.track === "premium"
          ? value.track
          : null,
      baseChestId,
      steps: [...value.steps],
      clicks: value.clicks,
      finalTier,
      finalChestId,
      startedAt: value.startedAt,
    },
    repaired: false,
  };
}

export const SHOP_ROLL_CHEST_DROPS = Object.freeze([
  Object.freeze({ chestId: "chest-common", chance: 0.003 }),
  Object.freeze({ chestId: "chest-rare", chance: 0.00095 }),
  Object.freeze({ chestId: "chest-epic", chance: 0.00038 }),
  Object.freeze({ chestId: "chest-mythic", chance: 0.00012 }),
  Object.freeze({ chestId: "chest-godly", chance: 0.00005 }),
]);

export const SEASONAL_ROLL_CHEST_CHANCES = Object.freeze({
  common: 0.0014,
  rare: 0.00045,
  epic: 0.00015,
});

export function rollChestDropTable({
  seasonId = null,
  passActive = false,
} = {}) {
  const rows = SHOP_ROLL_CHEST_DROPS.map((entry) => ({
    chestId: entry.chestId,
    chance: entry.chance,
    seasonal: false,
  }));
  if (passActive && typeof seasonId === "string" && seasonId) {
    const seasonal = seasonalChestsForSeason(seasonId);
    for (const chest of seasonal) {
      const chance = SEASONAL_ROLL_CHEST_CHANCES[chest.tier] ?? 0;
      if (chance > 0) {
        rows.push({
          chestId: chest.id,
          chance,
          seasonal: true,
        });
      }
    }
  }
  return rows;
}

export function rollChestDrop(unit, options = {}) {
  if (!Number.isFinite(unit) || unit < 0 || unit >= 1) return null;
  let cursor = 0;
  for (const row of rollChestDropTable(options)) {
    cursor += row.chance;
    if (unit < cursor) return row.chestId;
  }
  return null;
}

export function isValidRollChestDrop(
  chestId,
  { seasonId = null, passActive = false } = {},
) {
  if (typeof chestId !== "string" || !chestId) return false;
  return rollChestDropTable({ seasonId, passActive }).some(
    (row) => row.chestId === chestId,
  );
}
