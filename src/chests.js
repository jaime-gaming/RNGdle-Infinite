import manifest from "./data/game-index.json" with { type: "json" };
import { PETS, petById } from "./pets.js";
import { passBoostById } from "./battle-pass.js";
import { randomInt, randomUnit } from "./random.js";

export const CHEST_SLOT_COUNT = 6;

export const TIER_ORDER = Object.freeze(manifest.tiers.map((tier) => tier.id));

export const TIER_LABELS = Object.freeze({
  trash: "Trash",
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  anomaly: "Anomaly",
  mythic: "Mythic",
  godly: "GODLY",
});

export const CHEST_FAMILY = {
  id: "chests",
  label: "Vault & Chests",
  blurb: "Permanent auras discovered inside opened chests.",
  font: '"Space Mono", monospace',
  tracking: "0.08em",
  casing: "uppercase",
  weight: 700,
  eventOnly: true,
};

export const CHEST_AURAS = [
  {
    id: "chest-brass",
    kind: "aura",
    name: "Brass Latch",
    family: "chests",
    eventOnly: true,
    chestReward: true,
    swatch: ["#3f2d14", "#e7c27d"],
    icon: "chest",
    duplicateEP: 42_000,
    description:
      "Brushed vault brass with warm corner rivets. Found inside chests on Rare or higher slot rolls.",
  },
  {
    id: "chest-sapphire",
    kind: "aura",
    name: "Vault Sapphire",
    family: "chests",
    eventOnly: true,
    chestReward: true,
    swatch: ["#0c2748", "#60a5fa"],
    icon: "chest",
    duplicateEP: 105_000,
    description:
      "Cut blue glass over a locked iron frame. Found inside chests on Epic or higher slot rolls.",
  },
  {
    id: "chest-amethyst",
    kind: "aura",
    name: "Relic Amethyst",
    family: "chests",
    eventOnly: true,
    chestReward: true,
    swatch: ["#2e1065", "#c084fc"],
    icon: "chest",
    duplicateEP: 165_000,
    description:
      "Deep violet facets catching vault light. Found inside chests on Anomaly or higher slot rolls.",
  },
  {
    id: "chest-sunfire",
    kind: "aura",
    name: "Gilded Sunfire",
    family: "chests",
    eventOnly: true,
    chestReward: true,
    swatch: ["#4a1d06", "#fb923c"],
    icon: "chest",
    duplicateEP: 380_000,
    description:
      "Molten amber filigree forged inside high vaults. Found on Mythic or higher slot rolls.",
  },
  {
    id: "chest-sovereign",
    kind: "aura",
    name: "Sovereign Crown",
    family: "chests",
    eventOnly: true,
    chestReward: true,
    swatch: ["#3b1f05", "#fde047"],
    icon: "chest",
    duplicateEP: 720_000,
    description:
      "Radiant imperial gold reserved for the highest pulls. Found on GODLY slot rolls.",
  },
];

export const chestAuraById = new Map(
  CHEST_AURAS.map((aura) => [aura.id, aura]),
);

export const SHOP_AURA_CATALOG = Object.freeze([
  {
    id: "starfall",
    name: "Starfall",
    price: 40_000,
    swatch: ["#fde68a", "#a16207"],
  },
  {
    id: "tidepool",
    name: "Tidepool",
    price: 100_000,
    swatch: ["#22d3ee", "#0e7490"],
  },
  {
    id: "aurora",
    name: "Aurora Veil",
    price: 200_000,
    swatch: ["#10b981", "#a78bfa"],
  },
  {
    id: "static",
    name: "Static Veil",
    price: 260_000,
    swatch: ["#e2e8f0", "#475569"],
  },
  {
    id: "frostglass",
    name: "Frostglass",
    price: 320_000,
    swatch: ["#bae6fd", "#7dd3fc"],
  },
  {
    id: "downpour",
    name: "Downpour",
    price: 380_000,
    swatch: ["#93c5fd", "#1e3a8a"],
  },
  {
    id: "verdant",
    name: "Verdant Bloom",
    price: 450_000,
    swatch: ["#4ade80", "#166534"],
  },
  {
    id: "nebula",
    name: "Nebula Drift",
    price: 520_000,
    swatch: ["#7c3aed", "#2563eb"],
  },
  {
    id: "emberwake",
    name: "Emberwake",
    price: 600_000,
    swatch: ["#fb923c", "#dc2626"],
  },
  {
    id: "halcyon",
    name: "Halcyon",
    price: 640_000,
    swatch: ["#5eead4", "#fbbf24"],
  },
  {
    id: "solstice",
    name: "Solstice Ring",
    price: 780_000,
    swatch: ["#fb923c", "#fbbf24"],
  },
  {
    id: "bitstorm",
    name: "Bit Storm",
    price: 880_000,
    swatch: ["#22c55e", "#14532d"],
  },
  {
    id: "orbit",
    name: "Orbital Halo",
    price: 900_000,
    swatch: ["#38bdf8", "#6366f1"],
  },
  {
    id: "lumen",
    name: "Lumen Filigree",
    price: 1_050_000,
    swatch: ["#fef3c7", "#f59e0b"],
  },
  {
    id: "circuit",
    name: "Circuit Bloom",
    price: 1_200_000,
    swatch: ["#4ade80", "#0f172a"],
  },
  {
    id: "blueprint",
    name: "Blueprint",
    price: 1_450_000,
    swatch: ["#60a5fa", "#1d4ed8"],
  },
  {
    id: "eclipse",
    name: "Eclipse Crown",
    price: 1_500_000,
    swatch: ["#f472b6", "#7c3aed"],
  },
  {
    id: "glitch",
    name: "Glitchwave",
    price: 1_650_000,
    swatch: ["#f472b6", "#22d3ee"],
  },
  {
    id: "scramble",
    name: "Scramble",
    price: 1_800_000,
    swatch: ["#fcd34d", "#78350f"],
  },
  {
    id: "obsidian",
    name: "Obsidian Edge",
    price: 1_900_000,
    swatch: ["#334155", "#a78bfa"],
  },
  {
    id: "prism",
    name: "Prismatic Bloom",
    price: 2_300_000,
    swatch: ["#f9a8d4", "#a78bfa"],
  },
  {
    id: "inkblot",
    name: "Inkblot",
    price: 2_400_000,
    swatch: ["#475569", "#0f172a"],
  },
  {
    id: "monolith",
    name: "Monolith",
    price: 2_700_000,
    swatch: ["#a8a29e", "#57534e"],
  },
  {
    id: "hexdump",
    name: "Hex Dump",
    price: 3_000_000,
    swatch: ["#38bdf8", "#1e3a8a"],
  },
  {
    id: "singularity",
    name: "Singularity",
    price: 3_500_000,
    swatch: ["#38bdf8", "#020617"],
  },
  {
    id: "chrono",
    name: "Chrono Dial",
    price: 4_200_000,
    swatch: ["#fcd34d", "#b45309"],
  },
]);

export const shopAuraById = new Map(
  SHOP_AURA_CATALOG.map((aura) => [aura.id, aura]),
);

export const SHOP_AURA_POOLS = Object.freeze({
  rare: Object.freeze(["starfall", "tidepool", "aurora"]),
  epic: Object.freeze([
    "static",
    "frostglass",
    "downpour",
    "verdant",
    "nebula",
    "emberwake",
  ]),
  anomaly: Object.freeze([
    "halcyon",
    "solstice",
    "bitstorm",
    "orbit",
    "lumen",
    "circuit",
  ]),
  mythic: Object.freeze([
    "blueprint",
    "eclipse",
    "glitch",
    "scramble",
    "obsidian",
    "prism",
  ]),
  godly: Object.freeze([
    "inkblot",
    "monolith",
    "hexdump",
    "singularity",
    "chrono",
  ]),
});

export const CHESTS = Object.freeze([
  {
    id: "chest-common",
    tier: "common",
    minTier: "common",
    name: "Common Chest",
    shortName: "Common",
    price: 165_000,
    slots: CHEST_SLOT_COUNT,
    accent: "#99a1af",
    glow: "#cbd5e1",
    surfaceA: "#2b303a",
    surfaceB: "#475569",
    blurb:
      "Draws at Common or higher, with a slim shot to climb into rarer vault tiers.",
  },
  {
    id: "chest-rare",
    tier: "rare",
    minTier: "rare",
    name: "Rare Chest",
    shortName: "Rare",
    price: 480_000,
    slots: CHEST_SLOT_COUNT,
    accent: "#51a2ff",
    glow: "#93c5fd",
    surfaceA: "#11224d",
    surfaceB: "#1d4ed8",
    blurb:
      "Skips Common and Uncommon completely. Every slot pulls Rare or higher.",
  },
  {
    id: "chest-epic",
    tier: "epic",
    minTier: "epic",
    name: "Epic Chest",
    shortName: "Epic",
    price: 950_000,
    slots: CHEST_SLOT_COUNT,
    accent: "#c27aff",
    glow: "#e9d5ff",
    surfaceA: "#2b1048",
    surfaceB: "#7e22ce",
    blurb:
      "Heavy violet vault casing. Every slot pulls Epic, Anomaly, Mythic or GODLY.",
  },
  {
    id: "chest-mythic",
    tier: "mythic",
    minTier: "mythic",
    name: "Mythic Chest",
    shortName: "Mythic",
    price: 3_200_000,
    slots: CHEST_SLOT_COUNT,
    accent: "#f472b6",
    glow: "#fda5d5",
    surfaceA: "#4c0829",
    surfaceB: "#9d174d",
    blurb:
      "Prismatic high-tier lockbox. Every slot guarantees Mythic or GODLY numbers.",
  },
  {
    id: "chest-godly",
    tier: "godly",
    minTier: "godly",
    name: "GODLY Chest",
    shortName: "GODLY",
    price: 6_000_000,
    slots: CHEST_SLOT_COUNT,
    accent: "#f59e0b",
    glow: "#fde68a",
    surfaceA: "#451a03",
    surfaceB: "#b45309",
    blurb: "The pinnacle vault. Every slot pulls genuine GODLY numbers.",
  },
]);

export const CHEST_TIERS = Object.freeze(CHESTS.map((chest) => chest.tier));
export const chestById = new Map(CHESTS.map((chest) => [chest.id, chest]));

const TIER_INDEX = new Map(TIER_ORDER.map((id, index) => [id, index]));

export function tierRank(tier) {
  return TIER_INDEX.get(tier) ?? -1;
}

export function tierAtLeast(actual, minimum) {
  const a = tierRank(actual);
  const b = tierRank(minimum);
  return a >= 0 && b >= 0 && a >= b;
}

export function tierLabel(tier) {
  return TIER_LABELS[tier] ?? "Common";
}

export function chestOdds(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  const start = tierRank(chest.minTier);
  const eligible = manifest.tiers.slice(start);
  const total = eligible.reduce((sum, entry) => sum + entry.count, 0);
  return eligible.map((entry) => ({
    tier: entry.id,
    label: tierLabel(entry.id),
    count: entry.count,
    probability: total > 0 ? entry.count / total : 0,
    percent: total > 0 ? (100 * entry.count) / total : 0,
  }));
}

const BOOST_VALUE_EP = Object.freeze({
  "boost-spark": 42_000,
  "boost-surge": 90_000,
  "boost-overdrive": 165_000,
});

export const CHEST_BPEP_FALLBACK_EP = 65;

const SKIP_VALUE_EP = 110_000;

const BONUS_CHEST_VALUE_EP = Object.freeze({
  "chest-common": 98_000,
  "chest-rare": 290_000,
  "chest-epic": 570_000,
});

const PET_POOLS = Object.freeze({
  rare: ["pebble", "moth", "moss"],
  epic: ["moth", "moss", "kit", "snail"],
  anomaly: ["kit", "snail", "jelly", "bee"],
  mythic: ["jelly", "bee", "corvid", "owl", "turtle", "crab"],
  godly: ["griffin", "unicorn", "serpent", "axolotl", "dragonet"],
});

export const CHEST_REWARD_TABLES = Object.freeze({
  common: [
    { kind: "ep", weight: 74, min: 2_000, max: 5_000, step: 500 },
    {
      kind: "ep",
      variant: "cache",
      weight: 10,
      min: 8_000,
      max: 14_000,
      step: 1_000,
    },
    { kind: "bpep", weight: 16, min: 25, max: 60, step: 5, fallbackEP: 2_600 },
  ],
  uncommon: [
    { kind: "ep", weight: 66, min: 4_500, max: 9_000, step: 500 },
    {
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 14_000,
      max: 24_000,
      step: 1_000,
    },
    { kind: "bpep", weight: 18, min: 50, max: 110, step: 5, fallbackEP: 5_200 },
    { kind: "boost", weight: 4, boostId: "boost-spark", charges: 1 },
  ],
  rare: [
    { kind: "ep", weight: 56, min: 9_000, max: 17_000, step: 500 },
    {
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 28_000,
      max: 44_000,
      step: 1_000,
    },
    {
      kind: "bpep",
      weight: 16,
      min: 100,
      max: 180,
      step: 10,
      fallbackEP: 9_100,
    },
    { kind: "boost", weight: 6, boostId: "boost-spark", charges: 1 },
    { kind: "skip", weight: 2, count: 1, duplicateEP: 45_000 },
    { kind: "pet", weight: 3, pool: "rare", duplicateEP: 22_000 },
    { kind: "shop-aura", weight: 3, pool: "rare", duplicateEP: 36_000 },
    { kind: "aura", weight: 2, auraId: "chest-brass", duplicateEP: 42_000 },
  ],
  epic: [
    { kind: "ep", weight: 49, min: 25_000, max: 45_000, step: 1_000 },
    {
      kind: "ep",
      variant: "cache",
      weight: 11,
      min: 70_000,
      max: 110_000,
      step: 2_000,
    },
    {
      kind: "bpep",
      weight: 15,
      min: 260,
      max: 460,
      step: 20,
      fallbackEP: 23_400,
    },
    { kind: "boost", weight: 8, boostId: "boost-spark", charges: 1 },
    { kind: "boost", weight: 4, boostId: "boost-surge", charges: 1 },
    { kind: "skip", weight: 3, count: 1, duplicateEP: 65_000 },
    { kind: "chest", weight: 2, chestId: "chest-common", count: 1 },
    { kind: "pet", weight: 3, pool: "epic", duplicateEP: 58_000 },
    { kind: "shop-aura", weight: 3, pool: "epic", duplicateEP: 85_000 },
    { kind: "aura", weight: 2, auraId: "chest-sapphire", duplicateEP: 105_000 },
  ],
  anomaly: [
    { kind: "ep", weight: 45, min: 45_000, max: 78_000, step: 1_000 },
    {
      kind: "ep",
      variant: "cache",
      weight: 12,
      min: 120_000,
      max: 185_000,
      step: 5_000,
    },
    {
      kind: "bpep",
      weight: 13,
      min: 450,
      max: 750,
      step: 25,
      fallbackEP: 39_000,
    },
    { kind: "boost", weight: 10, boostId: "boost-surge", charges: 1 },
    { kind: "boost", weight: 4, boostId: "boost-overdrive", charges: 1 },
    { kind: "skip", weight: 4, count: 1, duplicateEP: 85_000 },
    { kind: "chest", weight: 3, chestId: "chest-common", count: 1 },
    { kind: "pet", weight: 3, pool: "anomaly", duplicateEP: 95_000 },
    { kind: "shop-aura", weight: 3.5, pool: "anomaly", duplicateEP: 135_000 },
    {
      kind: "aura",
      weight: 2.5,
      auraId: "chest-amethyst",
      duplicateEP: 165_000,
    },
  ],
  mythic: [
    { kind: "ep", weight: 44, min: 155_000, max: 255_000, step: 5_000 },
    {
      kind: "ep",
      variant: "cache",
      weight: 13,
      min: 390_000,
      max: 580_000,
      step: 10_000,
    },
    {
      kind: "bpep",
      weight: 11,
      min: 1_200,
      max: 2_000,
      step: 100,
      fallbackEP: 104_000,
    },
    { kind: "boost", weight: 8, boostId: "boost-surge", charges: 2 },
    { kind: "boost", weight: 6, boostId: "boost-overdrive", charges: 1 },
    { kind: "skip", weight: 3, count: 1, duplicateEP: 140_000 },
    { kind: "chest", weight: 4, chestId: "chest-rare", count: 1 },
    { kind: "pet", weight: 4, pool: "mythic", duplicateEP: 260_000 },
    { kind: "shop-aura", weight: 4, pool: "mythic", duplicateEP: 320_000 },
    { kind: "aura", weight: 3, auraId: "chest-sunfire", duplicateEP: 380_000 },
  ],
  godly: [
    { kind: "ep", weight: 42, min: 410_000, max: 640_000, step: 10_000 },
    {
      kind: "ep",
      variant: "cache",
      weight: 13,
      min: 960_000,
      max: 1_360_000,
      step: 20_000,
    },
    {
      kind: "bpep",
      weight: 9,
      min: 3_200,
      max: 5_200,
      step: 250,
      fallbackEP: 273_000,
    },
    { kind: "boost", weight: 7, boostId: "boost-overdrive", charges: 2 },
    { kind: "boost", weight: 7, boostId: "boost-surge", charges: 3 },
    { kind: "chest", weight: 5, chestId: "chest-epic", count: 1 },
    { kind: "pet", weight: 6, pool: "godly", duplicateEP: 540_000 },
    { kind: "shop-aura", weight: 6, pool: "godly", duplicateEP: 620_000 },
    {
      kind: "aura",
      weight: 5,
      auraId: "chest-sovereign",
      duplicateEP: 720_000,
    },
  ],
});

function pickStepped(min, max, step, cryptoProvider) {
  const steps = Math.floor((max - min) / step) + 1;
  return min + randomInt(steps, cryptoProvider) * step;
}

function pickWeighted(entries, cryptoProvider) {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = randomUnit(cryptoProvider) * total;
  for (const entry of entries) {
    cursor -= entry.weight;
    if (cursor < 0) return entry;
  }
  return entries.at(-1);
}

export function rollSlotReward(
  tier,
  {
    owned = [],
    pets = [],
    passActive = false,
    cryptoProvider = globalThis.crypto,
  } = {},
) {
  const table = CHEST_REWARD_TABLES[tier] ?? CHEST_REWARD_TABLES.common;
  const entry = pickWeighted(table, cryptoProvider);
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
      return {
        kind: "ep",
        ep: bpep * CHEST_BPEP_FALLBACK_EP,
        fromBpep: true,
      };
    }
    return { kind: "bpep", bpep };
  }
  if (entry.kind === "boost") {
    const boost = passBoostById(entry.boostId);
    return {
      kind: "boost",
      boostId: entry.boostId,
      name: boost?.name ?? entry.boostId,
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
    const bonusChest = chestById.get(entry.chestId);
    return {
      kind: "chest",
      chestId: entry.chestId,
      name: bonusChest?.name ?? entry.chestId,
      count: entry.count ?? 1,
    };
  }
  if (entry.kind === "pet") {
    const pool = PET_POOLS[entry.pool] ?? [];
    const missing = pool.filter((id) => !pets.includes(id));
    const candidates = missing.length ? missing : pool;
    const petId = candidates[randomInt(candidates.length, cryptoProvider)];
    const pet = petById.get(petId);
    return {
      kind: "pet",
      petId,
      name: pet?.name ?? petId,
      duplicateEP: entry.duplicateEP,
    };
  }
  if (entry.kind === "shop-aura") {
    const pool = SHOP_AURA_POOLS[entry.pool] ?? [];
    const missing = pool.filter((id) => !owned.includes(id));
    const candidates = missing.length ? missing : pool;
    const auraId = candidates[randomInt(candidates.length, cryptoProvider)];
    const aura = shopAuraById.get(auraId);
    return {
      kind: "shop-aura",
      auraId,
      name: aura?.name ?? auraId,
      duplicateEP: entry.duplicateEP,
      alreadyOwned: owned.includes(auraId),
    };
  }
  if (entry.kind === "aura") {
    const aura = chestAuraById.get(entry.auraId);
    return {
      kind: "aura",
      auraId: entry.auraId,
      name: aura?.name ?? entry.auraId,
      duplicateEP: entry.duplicateEP,
      alreadyOwned: owned.includes(entry.auraId),
    };
  }
  return { kind: "ep", ep: 2_000 };
}

export function buildChestSlots(
  chestId,
  rolledNumbers,
  {
    owned = [],
    pets = [],
    passActive = false,
    cryptoProvider = globalThis.crypto,
  } = {},
) {
  const chest = chestById.get(chestId);
  if (!chest) throw new Error("That chest does not exist.");
  if (
    !Array.isArray(rolledNumbers) ||
    rolledNumbers.length !== CHEST_SLOT_COUNT
  )
    throw new Error("A chest requires six rolled numbers.");
  const projectedOwned = [...owned];
  const projectedPets = [...pets];
  return rolledNumbers.map((draw, index) => {
    const number = draw?.number;
    const tier = draw?.tier;
    if (
      !Number.isInteger(number) ||
      number < 0 ||
      number >= manifest.population
    )
      throw new Error("Invalid chest number.");
    if (!tierAtLeast(tier, chest.minTier))
      throw new Error("Rolled chest number is below the chest rarity.");
    const reward = rollSlotReward(tier, {
      owned: projectedOwned,
      pets: projectedPets,
      passActive,
      cryptoProvider,
    });
    if (
      (reward.kind === "aura" || reward.kind === "shop-aura") &&
      !projectedOwned.includes(reward.auraId)
    )
      projectedOwned.push(reward.auraId);
    if (reward.kind === "pet" && !projectedPets.includes(reward.petId))
      projectedPets.push(reward.petId);
    const { alreadyOwned: _, ...cleanReward } = reward;
    return {
      index,
      number,
      tier,
      reward: cleanReward,
      revealed: false,
      granted: null,
    };
  });
}

const validInt = (value) => Number.isSafeInteger(value) && value >= 0;

export function validRewardForTier(tier, reward) {
  if (!reward || typeof reward !== "object" || Array.isArray(reward))
    return false;
  const table = CHEST_REWARD_TABLES[tier];
  if (!table) return false;
  if (reward.kind === "ep") {
    if (!validInt(reward.ep) || reward.ep < 1) return false;
    return table.some((entry) => {
      if (entry.kind === "ep")
        return reward.ep >= entry.min && reward.ep <= entry.max;
      if (entry.kind === "bpep")
        return (
          reward.ep >= entry.min * CHEST_BPEP_FALLBACK_EP &&
          reward.ep <= entry.max * CHEST_BPEP_FALLBACK_EP
        );
      return false;
    });
  }
  if (reward.kind === "bpep") {
    if (!validInt(reward.bpep) || reward.bpep < 1) return false;
    return table.some(
      (entry) =>
        entry.kind === "bpep" &&
        reward.bpep >= entry.min &&
        reward.bpep <= entry.max,
    );
  }
  if (reward.kind === "boost") {
    return table.some(
      (entry) =>
        entry.kind === "boost" &&
        entry.boostId === reward.boostId &&
        entry.charges === reward.charges &&
        Boolean(passBoostById(reward.boostId)),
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
        (entry.count ?? 1) === (reward.count ?? 1) &&
        chestById.has(reward.chestId),
    );
  }
  if (reward.kind === "pet") {
    return table.some(
      (entry) =>
        entry.kind === "pet" &&
        (PET_POOLS[entry.pool] ?? []).includes(reward.petId) &&
        reward.duplicateEP === entry.duplicateEP &&
        petById.has(reward.petId),
    );
  }
  if (reward.kind === "shop-aura") {
    return table.some(
      (entry) =>
        entry.kind === "shop-aura" &&
        (SHOP_AURA_POOLS[entry.pool] ?? []).includes(reward.auraId) &&
        reward.duplicateEP === entry.duplicateEP &&
        shopAuraById.has(reward.auraId),
    );
  }
  if (reward.kind === "aura") {
    return table.some(
      (entry) =>
        entry.kind === "aura" &&
        entry.auraId === reward.auraId &&
        reward.duplicateEP === entry.duplicateEP &&
        chestAuraById.has(reward.auraId),
    );
  }
  return false;
}

function sanitizeReward(reward) {
  if (reward.kind === "ep") {
    return {
      kind: "ep",
      ep: reward.ep,
      ...(reward.variant === "cache" ? { variant: "cache" } : {}),
      ...(reward.fromBpep ? { fromBpep: true } : {}),
    };
  }
  if (reward.kind === "bpep") return { kind: "bpep", bpep: reward.bpep };
  if (reward.kind === "boost") {
    return {
      kind: "boost",
      boostId: reward.boostId,
      name: passBoostById(reward.boostId)?.name ?? reward.boostId,
      charges: reward.charges,
    };
  }
  if (reward.kind === "skip") {
    return {
      kind: "skip",
      count: reward.count ?? 1,
      duplicateEP: reward.duplicateEP,
    };
  }
  if (reward.kind === "chest") {
    return {
      kind: "chest",
      chestId: reward.chestId,
      name: chestById.get(reward.chestId)?.name ?? reward.chestId,
      count: reward.count ?? 1,
    };
  }
  if (reward.kind === "pet") {
    return {
      kind: "pet",
      petId: reward.petId,
      name: petById.get(reward.petId)?.name ?? reward.petId,
      duplicateEP: reward.duplicateEP,
    };
  }
  if (reward.kind === "shop-aura") {
    return {
      kind: "shop-aura",
      auraId: reward.auraId,
      name: shopAuraById.get(reward.auraId)?.name ?? reward.auraId,
      duplicateEP: reward.duplicateEP,
    };
  }
  return {
    kind: "aura",
    auraId: reward.auraId,
    name: chestAuraById.get(reward.auraId)?.name ?? reward.auraId,
    duplicateEP: reward.duplicateEP,
  };
}

export function parseGranted(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (value.kind === "ep" && validInt(value.ep))
    return {
      kind: "ep",
      ep: value.ep,
      ...(value.variant === "cache" ? { variant: "cache" } : {}),
      ...(value.duplicateOf && typeof value.duplicateOf === "string"
        ? { duplicateOf: value.duplicateOf.slice(0, 60) }
        : {}),
    };
  if (value.kind === "bpep" && validInt(value.bpep))
    return {
      kind: "bpep",
      bpep: value.bpep,
      ...(validInt(value.overflowEP) && value.overflowEP > 0
        ? { overflowEP: value.overflowEP }
        : {}),
      ...(validInt(value.overflowChests) && value.overflowChests > 0
        ? { overflowChests: value.overflowChests }
        : {}),
    };
  if (
    value.kind === "boost" &&
    passBoostById(value.boostId) &&
    validInt(value.charges) &&
    value.charges >= 1 &&
    value.charges <= 10
  )
    return {
      kind: "boost",
      boostId: value.boostId,
      name: passBoostById(value.boostId).name,
      charges: value.charges,
    };
  if (
    value.kind === "skip" &&
    validInt(value.count) &&
    value.count >= 1 &&
    value.count <= 4
  )
    return { kind: "skip", count: value.count };
  if (
    value.kind === "chest" &&
    chestById.has(value.chestId) &&
    validInt(value.count) &&
    value.count >= 1 &&
    value.count <= 10
  )
    return {
      kind: "chest",
      chestId: value.chestId,
      name: chestById.get(value.chestId).name,
      count: value.count,
    };
  if (value.kind === "pet" && petById.has(value.petId))
    return {
      kind: "pet",
      petId: value.petId,
      name: petById.get(value.petId).name,
    };
  if (value.kind === "shop-aura" && shopAuraById.has(value.auraId))
    return {
      kind: "shop-aura",
      auraId: value.auraId,
      name: shopAuraById.get(value.auraId).name,
    };
  if (value.kind === "aura" && chestAuraById.has(value.auraId))
    return {
      kind: "aura",
      auraId: value.auraId,
      name: chestAuraById.get(value.auraId).name,
    };
  return null;
}

export function parsePendingChest(value) {
  if (value == null) return { pendingChest: null, repaired: false };
  if (typeof value !== "object" || Array.isArray(value))
    return { pendingChest: null, repaired: true };
  const chest = chestById.get(value.chestId);
  if (
    !chest ||
    typeof value.id !== "string" ||
    !value.id ||
    value.id.length > 100 ||
    !validInt(value.openedAt) ||
    value.openedAt > 8640000000000000 ||
    !Array.isArray(value.slots) ||
    value.slots.length !== CHEST_SLOT_COUNT
  )
    return { pendingChest: null, repaired: true };

  const slots = [];
  for (let index = 0; index < CHEST_SLOT_COUNT; index += 1) {
    const slot = value.slots[index];
    if (
      !slot ||
      typeof slot !== "object" ||
      Array.isArray(slot) ||
      !Number.isInteger(slot.number) ||
      slot.number < 0 ||
      slot.number >= manifest.population ||
      !tierAtLeast(slot.tier, chest.minTier) ||
      !validRewardForTier(slot.tier, slot.reward)
    )
      return { pendingChest: null, repaired: true };
    const revealed = slot.revealed === true;
    slots.push({
      index,
      number: slot.number,
      tier: slot.tier,
      reward: sanitizeReward(slot.reward),
      revealed,
      granted: revealed ? parseGranted(slot.granted) : null,
    });
  }

  return {
    pendingChest: {
      id: value.id,
      chestId: chest.id,
      price: validInt(value.price) ? value.price : chest.price,
      openedAt: value.openedAt,
      slots,
    },
    repaired: false,
  };
}

export const MAX_BANKED_CHESTS = 9999;

export function emptyChestStats() {
  return {
    opened: 0,
    spent: 0,
    byTier: Object.fromEntries(CHEST_TIERS.map((tier) => [tier, 0])),
    banked: {},
  };
}

export function bankedChestCount(chests, chestId) {
  const value = chests?.banked?.[chestId];
  return Number.isSafeInteger(value) && value > 0
    ? Math.min(MAX_BANKED_CHESTS, value)
    : 0;
}

export function totalBankedChests(chests) {
  return CHESTS.reduce(
    (sum, chest) => sum + bankedChestCount(chests, chest.id),
    0,
  );
}

export function addBankedChests(chests, chestId, count = 1) {
  const base = chests ?? emptyChestStats();
  if (!chestById.has(chestId) || !Number.isInteger(count) || count <= 0)
    return base;
  const nextCount = Math.min(
    MAX_BANKED_CHESTS,
    bankedChestCount(base, chestId) + count,
  );
  return {
    ...emptyChestStats(),
    ...base,
    byTier: { ...emptyChestStats().byTier, ...(base.byTier ?? {}) },
    banked: { ...(base.banked ?? {}), [chestId]: nextCount },
  };
}

export function consumeBankedChest(chests, chestId) {
  const base = chests ?? emptyChestStats();
  const current = bankedChestCount(base, chestId);
  if (current < 1) return null;
  const nextBanked = { ...(base.banked ?? {}) };
  if (current === 1) delete nextBanked[chestId];
  else nextBanked[chestId] = current - 1;
  return {
    ...emptyChestStats(),
    ...base,
    byTier: { ...emptyChestStats().byTier, ...(base.byTier ?? {}) },
    banked: nextBanked,
  };
}

export function parseChestStats(value) {
  if (value == null) return { chests: emptyChestStats(), repaired: false };
  if (typeof value !== "object" || Array.isArray(value))
    return { chests: emptyChestStats(), repaired: true };
  let repaired = false;
  const byTier = {};
  let sum = 0;
  for (const tier of CHEST_TIERS) {
    const count = value.byTier?.[tier];
    if (validInt(count)) {
      byTier[tier] = count;
      sum += count;
    } else {
      byTier[tier] = 0;
      if (count !== undefined) repaired = true;
    }
  }
  const opened = validInt(value.opened) ? Math.max(value.opened, sum) : sum;
  if (opened !== (value.opened ?? 0)) repaired = true;
  const spent = validInt(value.spent) ? value.spent : 0;
  if (spent !== (value.spent ?? 0)) repaired = true;
  const banked = {};
  if (value.banked !== undefined) {
    if (
      !value.banked ||
      typeof value.banked !== "object" ||
      Array.isArray(value.banked)
    ) {
      repaired = true;
    } else {
      for (const [id, raw] of Object.entries(value.banked)) {
        if (!chestById.has(id) || !validInt(raw)) {
          repaired = true;
          continue;
        }
        const clamped = Math.min(MAX_BANKED_CHESTS, raw);
        if (clamped !== raw) repaired = true;
        if (clamped > 0) banked[id] = clamped;
      }
    }
  }
  return { chests: { opened, spent, byTier, banked }, repaired };
}

export function chestHistorySummary(slots = []) {
  let totalEP = 0;
  let totalBPEP = 0;
  let boosts = 0;
  let skips = 0;
  const bonusChests = [];
  const cosmetics = [];
  const pets = [];
  for (const slot of slots) {
    const item = slot?.granted ?? slot?.reward;
    if (!item) continue;
    if (item.kind === "ep") totalEP += item.ep ?? 0;
    else if (item.kind === "bpep") {
      totalBPEP += item.bpep ?? 0;
      totalEP += item.overflowEP ?? 0;
      if (item.overflowChests) {
        for (let i = 0; i < item.overflowChests; i += 1)
          bonusChests.push("Common Chest");
      }
    } else if (item.kind === "boost") boosts += item.charges ?? 0;
    else if (item.kind === "skip") skips += item.count ?? 1;
    else if (item.kind === "chest") {
      const label = item.name ?? chestById.get(item.chestId)?.name ?? "Chest";
      const count = item.count ?? 1;
      for (let i = 0; i < count; i += 1) bonusChests.push(label);
    } else if (item.kind === "aura" || item.kind === "shop-aura")
      cosmetics.push(item.name ?? item.auraId);
    else if (item.kind === "pet") pets.push(item.name ?? item.petId);
  }
  return { totalEP, totalBPEP, boosts, skips, bonusChests, cosmetics, pets };
}

export function tierExpectedValue(tier, { directEpOnly = false } = {}) {
  const table = CHEST_REWARD_TABLES[tier];
  if (!table) return 0;
  const totalWeight = table.reduce((sum, entry) => sum + entry.weight, 0);
  let total = 0;
  for (const entry of table) {
    const share = entry.weight / totalWeight;
    if (entry.kind === "ep") {
      total += share * ((entry.min + entry.max) / 2);
    } else if (entry.kind === "bpep") {
      total += share * (((entry.min + entry.max) / 2) * CHEST_BPEP_FALLBACK_EP);
    } else if (entry.kind === "boost") {
      if (!directEpOnly)
        total += share * (BOOST_VALUE_EP[entry.boostId] ?? 0) * entry.charges;
    } else if (entry.kind === "skip") {
      total += share * (directEpOnly ? entry.duplicateEP : SKIP_VALUE_EP);
    } else if (entry.kind === "chest") {
      if (!directEpOnly)
        total +=
          share *
          (BONUS_CHEST_VALUE_EP[entry.chestId] ?? 0) *
          (entry.count ?? 1);
    } else if (
      entry.kind === "pet" ||
      entry.kind === "aura" ||
      entry.kind === "shop-aura"
    ) {
      total += share * entry.duplicateEP;
    }
  }
  return total;
}

export function chestExpectedValue(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return null;
  const odds = chestOdds(chest);
  const slotValue = odds.reduce(
    (sum, entry) => sum + entry.probability * tierExpectedValue(entry.tier),
    0,
  );
  const slotDirectEP = odds.reduce(
    (sum, entry) =>
      sum +
      entry.probability * tierExpectedValue(entry.tier, { directEpOnly: true }),
    0,
  );
  return {
    id: chest.id,
    price: chest.price,
    expectedValueEP: Math.round(slotValue * chest.slots),
    expectedRatio: Number(((slotValue * chest.slots) / chest.price).toFixed(3)),
    expectedDirectEP: Math.round(slotDirectEP * chest.slots),
    directEpRatio: Number(
      ((slotDirectEP * chest.slots) / chest.price).toFixed(3),
    ),
  };
}

export function chestRewardLabel(item, formatEP) {
  if (!item) return "";
  if (item.kind === "ep") {
    if (item.duplicateOf)
      return `+${formatEP(item.ep)} EP (${item.duplicateOf} owned)`;
    if (item.variant === "cache") return `Cache: +${formatEP(item.ep)} EP`;
    return `+${formatEP(item.ep)} EP`;
  }
  if (item.kind === "bpep") {
    const base = `+${item.bpep.toLocaleString("en-US")} BPEP`;
    if (item.overflowChests) {
      const label =
        item.overflowChests === 1
          ? "1 Common Chest"
          : `${item.overflowChests} Common Chests`;
      return `${base} (+${label})`;
    }
    return item.overflowEP
      ? `${base} (+${formatEP(item.overflowEP)} EP)`
      : base;
  }
  if (item.kind === "boost") {
    const count = item.charges ?? 1;
    const name = item.name ?? passBoostById(item.boostId)?.name ?? "Boost";
    return `${count}× ${name}`;
  }
  if (item.kind === "skip") {
    const count = item.count ?? 1;
    return count === 1 ? "+1 Task Skip" : `+${count} Task Skips`;
  }
  if (item.kind === "chest") {
    const count = item.count ?? 1;
    const name = item.name ?? chestById.get(item.chestId)?.name ?? "Chest";
    return count === 1 ? `Bonus: ${name}` : `Bonus: ${count}× ${name}`;
  }
  if (item.kind === "pet") {
    const name = item.name ?? petById.get(item.petId)?.name ?? "Companion";
    return `Companion: ${name}`;
  }
  if (item.kind === "shop-aura") {
    const name = item.name ?? shopAuraById.get(item.auraId)?.name ?? "Aura";
    return `Shop Aura: ${name}`;
  }
  if (item.kind === "aura") {
    const name = item.name ?? chestAuraById.get(item.auraId)?.name ?? "Aura";
    return `Vault Aura: ${name}`;
  }
  return "";
}

export function chestAuraIds() {
  return CHEST_AURAS.map((aura) => aura.id);
}

export function chestPetPool(tier) {
  return (PET_POOLS[tier] ?? [])
    .map((id) => PETS.find((pet) => pet.id === id))
    .filter(Boolean);
}

export function chestShopAuraPool(tier) {
  return (SHOP_AURA_POOLS[tier] ?? [])
    .map((id) => shopAuraById.get(id))
    .filter(Boolean);
}

export const CHEST_REWARD_TIERS = Object.freeze([
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
]);

export function chestTierRewards(tier) {
  const table = CHEST_REWARD_TABLES[tier];
  if (!table) return [];
  const totalWeight = table.reduce((sum, entry) => sum + entry.weight, 0);
  return table.map((entry) => {
    const probability = entry.weight / totalWeight;
    const base = {
      ...entry,
      probability,
      percent: probability * 100,
    };
    if (entry.kind === "boost") {
      return { ...base, boost: passBoostById(entry.boostId) ?? null };
    }
    if (entry.kind === "chest") {
      return { ...base, chest: chestById.get(entry.chestId) ?? null };
    }
    if (entry.kind === "pet") {
      return { ...base, pets: chestPetPool(entry.pool) };
    }
    if (entry.kind === "shop-aura") {
      return { ...base, auras: chestShopAuraPool(entry.pool) };
    }
    if (entry.kind === "aura") {
      return { ...base, aura: chestAuraById.get(entry.auraId) ?? null };
    }
    return base;
  });
}

export const REWARD_CATEGORIES = Object.freeze([
  { id: "ep", label: "EP", color: "#64748b" },
  { id: "cache", label: "Vault Cache EP", color: "#14b8a6" },
  { id: "bpep", label: "Pass BPEP", color: "#ff9f1c" },
  { id: "boost", label: "Boosts", color: "#3b82f6" },
  { id: "skip", label: "Task Skips", color: "#22c55e" },
  { id: "chest", label: "Bonus Chests", color: "#f97316" },
  { id: "pet", label: "Companions", color: "#ec4899" },
  { id: "shop-aura", label: "Shop Auras", color: "#a855f7" },
  { id: "aura", label: "Vault Auras", color: "#eab308" },
]);

export function entryCategory(entry) {
  if (entry.kind === "ep" && entry.variant === "cache") return "cache";
  return entry.kind;
}

export function tierRewardCategoryMix(tier) {
  const rewards = chestTierRewards(tier);
  const totals = new Map();
  for (const entry of rewards) {
    const key = entryCategory(entry);
    totals.set(key, (totals.get(key) ?? 0) + entry.percent);
  }
  return REWARD_CATEGORIES.map((category) => ({
    ...category,
    percent: totals.get(category.id) ?? 0,
  })).filter((item) => item.percent > 0);
}

export function chestRewardCategoryMix(chestOrId) {
  const odds = chestOdds(chestOrId);
  const totals = new Map();
  for (const slot of odds) {
    for (const entry of chestTierRewards(slot.tier)) {
      const key = entryCategory(entry);
      totals.set(
        key,
        (totals.get(key) ?? 0) + slot.probability * entry.percent,
      );
    }
  }
  return REWARD_CATEGORIES.map((category) => ({
    ...category,
    percent: totals.get(category.id) ?? 0,
  })).filter((item) => item.percent > 0);
}

export function chestReachableAuras(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  const found = [];
  for (const tier of CHEST_REWARD_TIERS) {
    if (!tierAtLeast(tier, chest.minTier)) continue;
    for (const entry of CHEST_REWARD_TABLES[tier] ?? []) {
      if (entry.kind !== "aura") continue;
      const aura = chestAuraById.get(entry.auraId);
      if (aura) found.push({ tier, aura, duplicateEP: entry.duplicateEP });
    }
  }
  return found;
}

export function chestReachableShopAuras(chestOrId) {
  const chest =
    typeof chestOrId === "string" ? chestById.get(chestOrId) : chestOrId;
  if (!chest) return [];
  const found = [];
  for (const tier of CHEST_REWARD_TIERS) {
    if (!tierAtLeast(tier, chest.minTier)) continue;
    for (const entry of CHEST_REWARD_TABLES[tier] ?? []) {
      if (entry.kind !== "shop-aura") continue;
      const pool = chestShopAuraPool(entry.pool);
      if (pool.length) {
        found.push({
          tier,
          auras: pool,
          duplicateEP: entry.duplicateEP,
        });
      }
    }
  }
  return found;
}
