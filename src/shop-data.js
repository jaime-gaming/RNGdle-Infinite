import { WINTER_COMPANION_SKINS } from "./winter-companions.js";
import { SKILLS, SKILL_SLOTS } from "./skills.js";
import {
  BATTLE_PASS_COSMETICS,
  BATTLE_PASS_FAMILY,
  BATTLE_PASS_PREMIUM_PRICE,
  BATTLE_PASS_VARIANT,
} from "./battle-pass.js";
import { RNGWEEN_COSMETICS, RNGWEEN_FAMILY } from "./rngween.js";
import { BLACK_FRIDAY_FAMILY, BLACK_FRIDAY_SKIN } from "./black-friday.js";
import { RNGMAS_COSMETICS, RNGMAS_FAMILY } from "./rngmas.js";
import { CHEST_AURAS, CHEST_FAMILY } from "./chests.js";

export const BASE_ROLL_MS = 45000;
export const BASE_COOLDOWN_MS = 60000;

export const ROLL_DURATIONS = [45000, 35000, 25000, 15000, 10000];
export const COOLDOWN_DURATIONS = [
  60000, 45000, 30000, 15000, 10000, 5000, 2000,
];
export const shopProducts = [
  {
    id: "quickwind-1",
    kind: "roll",
    name: "Quickwind I",
    price: 30000,
    value: 35000,
    from: 45000,
    icon: "speed",
    description:
      "Tighten the reveal from 45 seconds to 35. Every digit and badge still gets its moment.",
  },
  {
    id: "quickwind-2",
    kind: "roll",
    name: "Quickwind II",
    price: 110000,
    value: 25000,
    from: 35000,
    requires: "quickwind-1",
    icon: "speed",
    description:
      "Fine-tune the mechanism: your complete reveal takes 25 seconds.",
  },
  {
    id: "quickwind-3",
    kind: "roll",
    name: "Quickwind III",
    price: 380000,
    value: 15000,
    from: 25000,
    requires: "quickwind-2",
    icon: "speed",
    description:
      "A brisk 15-second reveal, with the original effects kept in sequence.",
  },
  {
    id: "quickwind-4",
    kind: "roll",
    name: "Quickwind IV",
    price: 1200000,
    value: 10000,
    from: 15000,
    requires: "quickwind-3",
    icon: "speed",
    lateGame: true,
    description:
      "The fastest reveal: 10 seconds. Digits, badges and rank keep their order, just closer together.",
  },
  {
    id: "clockwork-1",
    kind: "cooldown",
    name: "Clockwork I",
    price: 50000,
    value: 45000,
    from: 60000,
    icon: "clock",
    description:
      "A stronger spring brings your next roll around in 45 seconds.",
  },
  {
    id: "clockwork-2",
    kind: "cooldown",
    name: "Clockwork II",
    price: 180000,
    value: 30000,
    from: 45000,
    requires: "clockwork-1",
    icon: "clock",
    description:
      "Keep the clock turning. Reduce the wait between rolls to 30 seconds.",
  },
  {
    id: "clockwork-3",
    kind: "cooldown",
    name: "Clockwork III",
    price: 620000,
    value: 15000,
    from: 30000,
    requires: "clockwork-2",
    icon: "clock",
    description:
      "Reduce the cooldown to 15 seconds. Further tuning unlocks after this level.",
  },
  {
    id: "clockwork-4",
    kind: "cooldown",
    name: "Clockwork IV",
    price: 1700000,
    value: 10000,
    from: 15000,
    requires: "clockwork-3",
    icon: "clock",
    lateGame: true,
    description:
      "Precision timing cuts the cooldown from 15 to 10 seconds. Your full reveal is unchanged.",
  },
  {
    id: "clockwork-5",
    kind: "cooldown",
    name: "Clockwork V",
    price: 3800000,
    value: 5000,
    from: 10000,
    requires: "clockwork-4",
    icon: "clock",
    lateGame: true,
    description:
      "A 5-second cooldown. No reveal skipping and no change to your odds.",
  },
  {
    id: "clockwork-6",
    kind: "cooldown",
    name: "Clockwork VI",
    price: 9000000,
    value: 2000,
    from: 5000,
    requires: "clockwork-5",
    icon: "clock",
    lateGame: true,
    description:
      "The final escapement: a 2-second cooldown between complete reveals. Scores and odds are untouched.",
  },
  {
    id: "flywheel",
    kind: "pace",
    charges: 4,
    name: "Flywheel",
    price: 450000,
    icon: "flywheel",
    description:
      "Complete four online rolls to charge it. Your next roll keeps its full reveal but has no cooldown. Local profiles save charge. Auto-Roll counts; offline rolls do not.",
  },
  {
    id: "flywheel-2",
    kind: "pace",
    name: "Flywheel II",
    price: 1500000,
    charges: 2,
    requires: "flywheel",
    icon: "flywheel",
    lateGame: true,
    description:
      "Two completed online rolls charge a third roll with no cooldown. Keeps earned charge, up to the new limit. Offline rolls do not count.",
  },
  {
    id: "flywheel-3",
    kind: "pace",
    name: "Flywheel III",
    price: 3600000,
    charges: 1,
    requires: "flywheel-2",
    icon: "flywheel",
    lateGame: true,
    description:
      "One completed online roll charges the next: every other roll has no cooldown. The full reveal and normal EP rules remain.",
  },
  {
    id: "starfall",
    kind: "aura",
    name: "Starfall",
    price: 40000,
    family: "celestial",
    swatch: ["#fde68a", "#a16207"],
    icon: "stars",
    description:
      "A living constellation: golden twinkles and a drifting comet sweep across your rarity box.",
  },
  {
    id: "aurora",
    kind: "aura",
    name: "Aurora Veil",
    price: 200000,
    family: "celestial",
    swatch: ["#10b981", "#a78bfa"],
    icon: "aurora",
    description:
      "Flowing emerald and violet ribbons with a holographic sheen, layered over your original rarity colours.",
  },
  {
    id: "orbit",
    kind: "aura",
    name: "Orbital Halo",
    price: 900000,
    family: "celestial",
    swatch: ["#38bdf8", "#6366f1"],
    icon: "orbit",
    description:
      "A five-colour rainbow halo, twin orbital rings, and satellite lights frame every number.",
  },
  {
    id: "frostglass",
    kind: "aura",
    name: "Frostglass",
    price: 320000,
    family: "element",
    swatch: ["#bae6fd", "#7dd3fc"],
    icon: "ice",
    description:
      "Ice-blue facets and drifting crystal shards catch the light around your number.",
  },
  {
    id: "emberwake",
    kind: "aura",
    name: "Emberwake",
    price: 600000,
    family: "element",
    swatch: ["#fb923c", "#dc2626"],
    icon: "fire",
    description:
      "Rising embers and a warm furnace glow, without changing the rarity beneath.",
  },
  {
    id: "eclipse",
    kind: "aura",
    name: "Eclipse Crown",
    price: 1500000,
    family: "celestial",
    swatch: ["#f472b6", "#7c3aed"],
    icon: "eclipse",
    description:
      "A dark corona edged in gold, orbiting crescent rings, and a trail of stardust. Your rarity stays visible.",
  },
  {
    id: "prism",
    kind: "aura",
    name: "Prismatic Bloom",
    price: 2300000,
    family: "machine",
    swatch: ["#f9a8d4", "#a78bfa"],
    icon: "prism",
    description:
      "A luminous prism with rotating spectral petals and drifting light motes. A permanent finishing touch.",
  },
  {
    id: "tidepool",
    kind: "aura",
    name: "Tidepool",
    price: 100000,
    family: "element",
    swatch: ["#22d3ee", "#0e7490"],
    icon: "tide",
    description:
      "Slow turquoise swells and rising bubbles lap across your rarity box, like light through shallow water.",
  },
  {
    id: "verdant",
    kind: "aura",
    name: "Verdant Bloom",
    price: 450000,
    family: "element",
    swatch: ["#4ade80", "#166534"],
    icon: "leaf",
    description:
      "Creeping vines frame the box while pollen motes drift upward in a soft green glow.",
  },
  {
    id: "circuit",
    kind: "aura",
    name: "Circuit Bloom",
    price: 1200000,
    family: "machine",
    swatch: ["#4ade80", "#0f172a"],
    icon: "circuit",
    description:
      "Etched traces pulse with cyan data packets that race the border and flash at each corner node.",
  },
  {
    id: "obsidian",
    kind: "aura",
    name: "Obsidian Edge",
    price: 1900000,
    family: "void",
    swatch: ["#334155", "#a78bfa"],
    icon: "obsidian",
    description:
      "A matte volcanic-glass frame with a razor-thin magenta edge light and slow drifting ash.",
  },
  {
    id: "singularity",
    kind: "aura",
    name: "Singularity",
    price: 3500000,
    family: "void",
    swatch: ["#38bdf8", "#020617"],
    icon: "singularity",
    description:
      "A collapsing accretion disc bends light around your number, with an event-horizon ring and infalling sparks.",
  },
  {
    id: "nebula",
    kind: "aura",
    name: "Nebula Drift",
    price: 520000,
    family: "celestial",
    swatch: ["#7c3aed", "#2563eb"],
    icon: "nebula",
    description:
      "Slow violet and indigo clouds drift behind the number while a scatter of newborn stars winks in and out.",
  },
  {
    id: "solstice",
    kind: "aura",
    name: "Solstice Ring",
    price: 780000,
    family: "celestial",
    swatch: ["#fb923c", "#fbbf24"],
    icon: "solstice",
    description:
      "A warm ring of midsummer light turns around the box, trailing a soft lens flare across the frame.",
  },
  {
    id: "lumen",
    kind: "aura",
    name: "Lumen Filigree",
    price: 1050000,
    family: "celestial",
    swatch: ["#fef3c7", "#f59e0b"],
    icon: "lumen",
    description:
      "Hair-thin gold filigree draws itself into the corners, lit by a champagne glow that never washes out your rarity.",
  },
  {
    id: "glitch",
    kind: "aura",
    name: "Glitchwave",
    price: 1650000,
    family: "machine",
    swatch: ["#f472b6", "#22d3ee"],
    icon: "glitch",
    description:
      "Scanlines tear sideways in red, green and blue, and the frame skews for a heartbeat before it snaps back.",
  },
  {
    id: "monolith",
    kind: "aura",
    name: "Monolith",
    price: 2700000,
    family: "machine",
    swatch: ["#a8a29e", "#57534e"],
    icon: "monolith",
    description:
      "A heavy carved slab with a single seam of cold light, humming steady while the space around it darkens.",
  },
  {
    id: "chrono",
    kind: "aura",
    name: "Chrono Dial",
    price: 4200000,
    family: "machine",
    swatch: ["#fcd34d", "#b45309"],
    icon: "chrono",
    description:
      "Sixty engraved ticks ring the number and a single hand sweeps them, marking a second that never quite ends.",
  },
  {
    id: "halcyon",
    kind: "aura",
    name: "Halcyon",
    price: 640000,
    family: "celestial",
    swatch: ["#5eead4", "#fbbf24"],
    icon: "halcyon",
    description:
      "A calm tide of teal and gold that settles over the rarity box, bright at the edges and still in the middle.",
  },
  {
    id: "downpour",
    kind: "aura",
    name: "Downpour",
    price: 380000,
    family: "element",
    swatch: ["#93c5fd", "#1e3a8a"],
    icon: "downpour",
    description:
      "Rain runs down the inside of the box and slides off the digits, never covering them.",
  },
  {
    id: "blueprint",
    kind: "aura",
    name: "Blueprint",
    price: 1450000,
    family: "machine",
    swatch: ["#60a5fa", "#1d4ed8"],
    icon: "blueprint",
    description:
      "Drafting lines, hatch marks and a measuring rule drawn around your number like a plan that just passed review.",
  },
  {
    id: "inkblot",
    kind: "aura",
    name: "Inkblot",
    price: 2400000,
    family: "void",
    swatch: ["#475569", "#0f172a"],
    icon: "inkblot",
    description:
      "Two mirrored blooms of ink breathe in the corners of the box: dark, symmetric and faintly alive.",
  },

  {
    id: "static",
    kind: "aura",
    name: "Static Veil",
    price: 260000,
    family: "randomness",
    swatch: ["#e2e8f0", "#475569"],
    icon: "static",
    description:
      "Film grain and dead-channel snow crawl over your rarity box, never quite settling on a picture.",
  },
  {
    id: "bitstorm",
    kind: "aura",
    name: "Bit Storm",
    price: 880000,
    family: "randomness",
    swatch: ["#22c55e", "#14532d"],
    icon: "bitstorm",
    description:
      "Rows of ones and zeros fall behind your number, a terminal that is always reading and never finishes.",
  },
  {
    id: "scramble",
    kind: "aura",
    name: "Scramble",
    price: 1800000,
    family: "randomness",
    swatch: ["#fcd34d", "#78350f"],
    icon: "scramble",
    description:
      "Random digits flicker in the corners and reroll on every beat, as if the number has not decided yet.",
  },
  {
    id: "hexdump",
    kind: "aura",
    name: "Hex Dump",
    price: 3000000,
    family: "randomness",
    swatch: ["#38bdf8", "#1e3a8a"],
    icon: "hexdump",
    description:
      "Hex fragments drift around the box: the raw data under every roll, read out in the open.",
  },
  {
    id: "offline-roller",
    kind: "utility",
    name: "Offline Roller",
    price: 2600000,
    icon: "offline",
    requiresProfile: true,
    description:
      "One normal roll per full 10 minutes with the game closed, up to 24 hours (144 rolls). A background tab does not count. Rewards are saved when you return. Requires a saved game profile.",
  },
  {
    id: "offline-clock-1",
    kind: "offline",
    name: "Offline Clock I",
    price: 3600000,
    value: 450000,
    from: 600000,
    requires: "offline-roller",
    requiresProfile: true,
    icon: "offline",
    lateGame: true,
    description:
      "Earn one ordinary offline roll every 7½ minutes instead of 10. The roll cap is unchanged; it fills sooner.",
  },
  {
    id: "offline-clock-2",
    kind: "offline",
    name: "Offline Clock II",
    price: 5400000,
    value: 300000,
    from: 450000,
    requires: "offline-clock-1",
    requiresProfile: true,
    icon: "offline",
    lateGame: true,
    description:
      "Earn one ordinary offline roll every 5 minutes. Existing absences are settled before upgrading.",
  },
  {
    id: "offline-clock-3",
    kind: "offline",
    name: "Offline Clock III",
    price: 8500000,
    value: 180000,
    from: 300000,
    requires: "offline-clock-2",
    requiresProfile: true,
    icon: "offline",
    lateGame: true,
    description:
      "The final clock: one ordinary offline roll every 3 minutes. Absences are settled before the rate changes.",
  },
  {
    id: "offline-vault-1",
    kind: "offline-cap",
    name: "Offline Vault I",
    price: 6000000,
    value: 216,
    from: 144,
    requires: "offline-clock-1",
    requiresProfile: true,
    icon: "vault",
    lateGame: true,
    description:
      "Store up to 216 offline rolls per absence instead of 144. Rates, odds and EP are unchanged.",
  },
  {
    id: "offline-vault-2",
    kind: "offline-cap",
    name: "Offline Vault II",
    price: 11000000,
    value: 288,
    from: 216,
    requires: "offline-vault-1",
    requiresProfile: true,
    icon: "vault",
    lateGame: true,
    description:
      "The largest vault: 288 offline rolls per absence. Every one is an ordinary roll, settled on return.",
  },
  {
    id: "offline-vault-3",
    kind: "offline-cap",
    name: "Offline Vault III",
    price: 18000000,
    value: 360,
    from: 288,
    requires: "offline-vault-2",
    requiresProfile: true,
    icon: "vault",
    lateGame: true,
    description:
      "The cellar under the vault: 360 offline rolls per absence, the highest the archive will hold.",
  },
  {
    id: "auto-roll",
    kind: "utility",
    name: "Auto-Roll",
    price: 1600000,
    icon: "auto",
    description:
      "Automatically start your next roll when it is ready. Toggle it on the Roll page; normal timings and odds still apply. Pauses away from the visible Roll page; off after reload.",
  },
  {
    id: "persistence-core",
    kind: "utility",
    name: "Persistence Core",
    price: 4800000,
    requires: "auto-roll",
    icon: "core",
    lateGame: true,
    description:
      "Auto-Roll remembers its switch after a reload and keeps running while this tab sits in the background. Timings, odds and single-credit settlement are unchanged.",
  },
  {
    id: "archive-lens",
    kind: "utility",
    name: "Archive Lens",
    price: 120000,
    icon: "lens",
    description:
      "Unlock number search and roll-tier filters across your entire activity archive. Your basic feed stays free.",
  },
  {
    id: "task-skip",
    kind: "utility",
    name: "Task Skip",
    price: 250000,
    icon: "skip",
    repeatable: true,
    description:
      "Swap one open task on your Tasks list for another from its pool: one token per use, kept across rebirths. One purchase every 18 hours, up to three in any four days, up to four held at once, with a 15-minute cooldown per cadence.",
  },
  {
    id: "battle-pass-premium",
    kind: "utility",
    name: "Premium Pass Track",
    price: BATTLE_PASS_PREMIUM_PRICE,
    icon: "pass",
    description:
      "Unlock this season’s extra reward track. Claim rewards from the Pass page; already claimed cosmetics stay yours.",
  },

  ...SKILLS.filter((skill) => skill.source === "shop").map((skill) => ({
    id: skill.id,
    kind: "skill",
    skillId: skill.id,
    name: skill.name,
    price: skill.price,
    icon: skill.icon,
    tint: skill.tint,
    charges: skill.charges,
    description: skill.description,
  })),
  ...SKILL_SLOTS.map((bay) => ({ ...bay })),
];

export const AURA_FAMILIES = [
  {
    id: "celestial",
    label: "Spaaaaaace",
    blurb: "Constellations, rings and haloes.",
    font: '"Space Mono", monospace',
    tracking: "0.04em",
    casing: "none",
    weight: 700,
  },
  {
    id: "element",
    label: "Earth",
    blurb: "Glass, tide, leaf and rain.",

    font: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
    tracking: "0.01em",
    casing: "none",
    weight: 400,
  },
  {
    id: "machine",
    label: "Electric Status",
    blurb: "Circuits, plans, dials and printed colour.",

    font: '"Space Mono", monospace',
    tracking: "0.02em",
    casing: "none",
    weight: 400,
  },
  {
    id: "void",
    label: "Deep Dark",
    blurb: "Stone, ink and the bottom of the well.",
    font: 'Georgia, "Times New Roman", serif',
    tracking: "0.04em",
    casing: "none",
    weight: 700,
  },
  {
    id: "randomness",
    label: "R4ND0MN3S5",
    blurb: "Binary rain, static, scrambled digits and hex.",
    font: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    tracking: "0.1em",
    casing: "uppercase",
    weight: 700,
  },
];

export const SHOP_SECTIONS = [
  {
    id: "skills",
    label: "Skills",
    icon: "skill",
    blurb: "Charged effects and the rack that fires them.",
  },
  {
    id: "pace",
    label: "Pace",
    icon: "pace",
    blurb: "Shorter reveals and shorter cooldowns.",
  },
  {
    id: "companions",
    label: "Companions",
    icon: "companion",
    blurb: "Finders of EP, one worn at a time.",
  },
  {
    id: "auras",
    label: "Auras",
    icon: "aura",
    blurb: "Cosmetics for the rarity box, never odds.",
  },
  {
    id: "chests",
    label: "Chests",
    icon: "chest",
    blurb: "Open rarity vaults for random balanced rewards.",
  },
  {
    id: "offline",
    label: "Offline",
    icon: "offline",
    blurb: "Earn while the game is closed, and store more.",
  },
  {
    id: "tools",
    label: "Tools",
    icon: "automation",
    blurb: "Automation and archive, same rules as always.",
  },
  {
    id: "more",
    label: "More",
    icon: "more",
    blurb: "Pass access and task utilities.",
  },
];

const SHELF_KINDS = {
  skills: ["skill", "skill-slot", "pace"],
  pace: ["roll", "cooldown"],
  auras: ["aura"],
  offline: ["offline", "offline-cap"],
  tools: ["utility"],
  more: ["utility"],
};

export function shelfOfProduct(item) {
  if (!item) return "";

  if (item.kind === "companion") return "companions";
  if (["task-skip", "battle-pass-premium"].includes(item.id)) return "more";
  const shelf = SHOP_SECTIONS.find((section) =>
    (SHELF_KINDS[section.id] ?? []).includes(item.kind),
  );

  return shelf?.id ?? "pace";
}

export function productsOnShelf(id) {
  const kinds = SHELF_KINDS[id];
  if (!kinds) return [];
  return shopProducts.filter((p) =>
    id === "more"
      ? ["task-skip", "battle-pass-premium"].includes(p.id)
      : kinds.includes(p.kind) && p.id !== "task-skip",
  );
}

export const SKILL_STOCK_WINDOW_MS = 300000;
export const SKILL_STOCK_SIZE = 3;

export function skillStockWindow(now) {
  return Math.floor(now / SKILL_STOCK_WINDOW_MS);
}

function shuffledShopSkills(windowIndex) {
  const ids = SKILLS.filter((skill) => skill.source === "shop").map(
    (skill) => skill.id,
  );
  let state = Math.imul(windowIndex + 1, 2654435761) >>> 0 || 1;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export function skillStock(windowIndex, owned = [], size = SKILL_STOCK_SIZE) {
  return shuffledShopSkills(windowIndex)
    .filter((id) => !owned.includes(id))
    .slice(0, size);
}

export function nextSkillStockOffset(windowIndex, owned, skillId) {
  for (let offset = 1; offset <= 24; offset++)
    if (skillStock(windowIndex + offset, owned).includes(skillId))
      return offset;
  return null;
}

export function productUnlocked(item, owned = []) {
  return !item.requires || owned.includes(item.requires);
}

export function nextUpgrade(owned, kind) {
  const track = shopProducts.filter((p) => p.kind === kind);
  return track.find((p) => !owned.includes(p.id)) ?? track.at(-1);
}
export const auraProducts = [
  ...BATTLE_PASS_COSMETICS,
  ...shopProducts.filter((item) => item.kind === "aura"),
  ...CHEST_AURAS,
  ...RNGWEEN_COSMETICS,
  BLACK_FRIDAY_SKIN,
  ...RNGMAS_COSMETICS,
];
export const productById = new Map(
  [
    ...shopProducts,
    ...CHEST_AURAS,
    ...RNGWEEN_COSMETICS,
    BLACK_FRIDAY_SKIN,
    ...RNGMAS_COSMETICS,
    ...BATTLE_PASS_COSMETICS,
    BATTLE_PASS_VARIANT,
    ...WINTER_COMPANION_SKINS,
  ].map((item) => [item.id, item]),
);

export const SPECIAL_AURA_COLLECTION = {
  id: "special",
  label: "Special & Limiteds",
  legacyHub: true,
  blurb: "One group per event or vault: permanent looks earned along the way.",
  font: "Georgia, serif",
  tracking: "0.02em",
  casing: "none",
  weight: 600,
};

export const EVENT_AURA_FAMILIES = [
  CHEST_FAMILY,
  RNGWEEN_FAMILY,
  BLACK_FRIDAY_FAMILY,
  RNGMAS_FAMILY,
  BATTLE_PASS_FAMILY,
];

export function auraFamilyById(id) {
  return (
    [...AURA_FAMILIES, ...EVENT_AURA_FAMILIES, SPECIAL_AURA_COLLECTION].find(
      (family) => family.id === id,
    ) ?? null
  );
}

export function visibleAuraFamilies(owned = []) {
  const families = [...AURA_FAMILIES];
  if (CHEST_AURAS.some((aura) => owned.includes(aura.id)))
    families.push(CHEST_FAMILY);
  if (RNGWEEN_COSMETICS.some((aura) => owned.includes(aura.id)))
    families.push(RNGWEEN_FAMILY);
  if (owned.includes(BLACK_FRIDAY_SKIN.id)) families.push(BLACK_FRIDAY_FAMILY);
  if (RNGMAS_COSMETICS.some((aura) => owned.includes(aura.id)))
    families.push(RNGMAS_FAMILY);
  if (BATTLE_PASS_COSMETICS.some((aura) => owned.includes(aura.id)))
    families.push(BATTLE_PASS_FAMILY);
  return families;
}

export function aurasInFamily(id, owned = []) {
  return auraProducts.filter(
    (aura) =>
      aura.family === id && (!aura.eventOnly || owned.includes(aura.id)),
  );
}

export function productPrice(item) {
  const price = item?.price;
  return Number.isFinite(price) ? Math.max(0, Math.trunc(price)) : 0;
}

export function rollSettings(owned = []) {
  return owned.reduce(
    (settings, id) => {
      const item = productById.get(id);
      if (item?.kind === "roll")
        settings.rollMS = Math.min(settings.rollMS, item.value);
      if (item?.kind === "cooldown")
        settings.cooldownMS = Math.min(settings.cooldownMS, item.value);
      return settings;
    },
    { rollMS: BASE_ROLL_MS, cooldownMS: BASE_COOLDOWN_MS },
  );
}
export function formatDuration(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function offlineSettings(owned = []) {
  return owned.reduce(
    (settings, id) => {
      const item = productById.get(id);
      if (item?.kind === "offline")
        settings.intervalMS = Math.min(settings.intervalMS, item.value);
      if (item?.kind === "offline-cap")
        settings.cap = Math.max(settings.cap, item.value);
      return settings;
    },
    { intervalMS: 600000, cap: 144 },
  );
}
