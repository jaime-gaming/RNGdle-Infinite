import fs from "node:fs";
import path from "node:path";
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import ChestOddsPage from "../../src/components/ChestOddsPage.jsx";
import ChestsShelf from "../../src/components/ChestsShelf.jsx";
import ChestOpening from "../../src/components/ChestOpening.jsx";
import ChestUpgrade from "../../src/components/ChestUpgrade.jsx";
import SkillBar from "../../src/components/SkillBar.jsx";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_DIGIT_COUNT,
  CHEST_REWARD_TIERS,
  CHEST_UPGRADE_CLICKS,
  SEASONAL_CHESTS,
  addBankedChests,
  bankedChestCount,
  buildChestDraw,
  buildChestUpgrade,
  expectedChestValue,
  tierAtLeast,
} from "../../src/chests.js";
import { createScoreTable } from "../../src/game-index.js";
import { tallyEntries } from "../../src/history-tally.js";
import {
  applyProgress,
  emptyProgress,
  parseAndRepairProgress,
} from "../../src/progress.js";
import { SettingsProvider } from "../../src/use-settings.jsx";
import manifest from "../../src/data/game-index.json" with { type: "json" };

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = (ms = 20) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

export async function run() {
  check(CHESTS.length === 5, "five shop chest rarities are registered");
  check(
    SEASONAL_CHESTS.length >= 3 &&
      SEASONAL_CHESTS.every((c) => c.shopAvailable === false && c.seasonal),
    "seasonal pass chests are registered as pass-exclusive",
  );
  for (const chest of CHESTS) {
    const ev = expectedChestValue(chest);
    check(
      ev.ratio >= 0.52 && ev.ratio <= 0.66 && ev.directRatio <= 0.56,
      `${chest.id} EV ratio stays balanced (${ev.ratio.toFixed(3)} total, ${ev.directRatio.toFixed(3)} direct EP)`,
    );
  }

  const epBinPath = path.resolve(
    process.cwd(),
    "public",
    manifest.files.ep.path.replace(/^\/+/, ""),
  );
  const epBytes = fs.readFileSync(epBinPath);
  const epBuffer = epBytes.buffer.slice(
    epBytes.byteOffset,
    epBytes.byteOffset + epBytes.byteLength,
  );
  const table = createScoreTable(epBuffer, manifest);
  for (const chest of CHESTS) {
    const draws = table.drawForMinTier(chest.minTier, 12);
    check(
      draws.length === 12 &&
        draws.every(
          (row) =>
            Number.isInteger(row.number) &&
            row.number >= 0 &&
            row.number < manifest.population &&
            tierAtLeast(row.tier, chest.minTier),
        ),
      `score table draws valid ${chest.minTier}+ numbers for ${chest.id}`,
    );
  }

  const shelfHost = document.createElement("div");
  document.body.append(shelfHost);
  const shelfRoot = createRoot(shelfHost);
  let chosen = null;
  let openedOdds = false;
  act(() =>
    shelfRoot.render(
      <SettingsProvider>
        <ChestsShelf
          balance={500_000}
          owned={[]}
          chestStats={{
            opened: 14,
            openedById: { "chest-common": 9, "chest-rare": 5 },
            spent: 0,
            byTier: {},
            banked: { "chest-s3-common": 2 },
          }}
          hasProfile
          onOpenChest={(id, opts) => {
            chosen = { id, opts };
          }}
          onOpenOdds={() => {
            openedOdds = true;
          }}
          onRequestProfile={() => {}}
        />
      </SettingsProvider>,
    ),
  );
  await settle();
  check(
    shelfHost.querySelectorAll(".shop-card[data-chest-id]").length === 5,
    "ChestsShelf renders all 5 shop chest cards in native .shop-card markup",
  );
  check(
    shelfHost.querySelectorAll(".chest-seasonal-pill").length === 1 &&
      !shelfHost.querySelector(".chest-pity-strip"),
    "ChestsShelf surfaces banked seasonal pass chests without buy buttons or pity UI",
  );
  check(
    !/\b6\s+rolls\b/i.test(shelfHost.textContent ?? "") &&
      !/\bopened\b/i.test(shelfHost.textContent ?? ""),
    "ChestsShelf omits '6 rolls' and opened counters",
  );
  const oddsLink = shelfHost.querySelector(".chest-odds-link");
  act(() => oddsLink?.click());
  await settle();
  check(
    openedOdds && oddsLink?.getAttribute("href") === "/shop/chests/odds",
    "Odds & rewards link routes to /shop/chests/odds",
  );
  const rareBuy = shelfHost.querySelector(
    '[data-chest-id="chest-rare"] .chest-buy-button',
  );
  act(() => rareBuy?.click());
  check(chosen?.id === "chest-rare", "clicking Open triggers chest purchase");

  act(() =>
    shelfRoot.render(
      <SettingsProvider>
        <ChestOddsPage owned={["chest-brass"]} onBack={() => {}} />
      </SettingsProvider>,
    ),
  );
  await settle();
  check(
    shelfHost.querySelectorAll("[data-odds-tier]").length ===
      CHEST_REWARD_TIERS.length &&
      shelfHost.querySelectorAll("[data-odds-aura]").length ===
        CHEST_AURAS.length &&
      !shelfHost.querySelector("#odds-pity-title"),
    "ChestOddsPage lists all reward tiers and exclusive vault auras without pity UI",
  );
  const inspectButtons = [
    ...shelfHost.querySelectorAll(".odds-chest-card .odds-focus-chip"),
  ];
  act(() => inspectButtons[3]?.click());
  await settle();
  check(
    Boolean(shelfHost.querySelector('[data-testid="odds-inspector-banner"]')) &&
      (
        shelfHost.querySelector('[data-odds-tier="common"]')?.textContent ?? ""
      ).includes("Below"),
    "ChestOddsPage inspector highlights drop chances per open and floor lockouts",
  );
  const seasonalOverviewChip = shelfHost.querySelector(
    '[data-testid="odds-seasonal-overview"] .odds-focus-chip',
  );
  act(() => seasonalOverviewChip?.click());
  await settle();
  check(
    Boolean(shelfHost.querySelector('[data-testid="odds-inspector-banner"]')) &&
      (
        shelfHost.querySelector('[data-testid="odds-inspector-banner"]')
          ?.textContent ?? ""
      ).includes("Upgradable Season 3 Chest"),
    "clicking a Season 3 chest card on the Shop tab switches to the Season 3 tables and inspects it",
  );
  act(() => shelfRoot.unmount());

  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: { id: "p-chest", username: "vaulttester", createdAt: 1 },
    balance: 1_000_000,
    totalEarned: 1_000_000,
    discovered: [],
    chests: addBankedChests(undefined, "chest-s3-common", 1),
  };

  let seasonalBuyBlocked = false;
  try {
    applyProgress(state, {
      type: "chest-buy",
      id: "chest:s3-bad",
      chestId: "chest-s3-common",
      at,
      draw: buildChestDraw(
        "chest-s3-common",
        table.drawForMinTier("common", 1),
        { owned: [], pets: [], passActive: true },
      ),
    });
  } catch {
    seasonalBuyBlocked = true;
  }
  check(seasonalBuyBlocked, "seasonal pass chest cannot be bought with EP");

  const freeOpened = applyProgress(state, {
    type: "chest-buy",
    id: "chest:free-s3",
    chestId: "chest-s3-common",
    useBanked: true,
    at,
    draw: buildChestDraw("chest-s3-common", table.drawForMinTier("common", 1), {
      owned: [],
      pets: [],
      passActive: true,
    }),
  });
  check(
    freeOpened.balance === 1_000_000 &&
      freeOpened.pendingChest?.price === 0 &&
      bankedChestCount(freeOpened.chests, "chest-s3-common") === 0,
    "banked seasonal pass chest opens at 0 EP and consumes 1 banked count",
  );

  const draw = buildChestDraw("chest-rare", table.drawForMinTier("rare", 1), {
    owned: state.owned,
    pets: state.pets,
    passActive: true,
  });
  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:test-1",
    chestId: "chest-rare",
    at,
    draw,
  });
  check(
    state.balance === 500_000 &&
      state.pendingChest?.digits.length === CHEST_DIGIT_COUNT &&
      state.pendingChest?.granted === null,
    "buying Rare Chest deducts 500,000 EP and stores 1 six-digit pending number",
  );

  let badBuyRejected = false;
  try {
    applyProgress(state, {
      type: "chest-buy",
      id: "chest:test-2",
      chestId: "chest-common",
      at,
      draw: buildChestDraw(
        "chest-common",
        table.drawForMinTier("common", 1),
        {},
      ),
    });
  } catch {
    badBuyRejected = true;
  }
  check(badBuyRejected, "cannot buy a second chest while one is pending");

  function Harness() {
    const [cur, setCur] = useState(state);
    state = cur;
    return (
      <SettingsProvider>
        <ChestOpening
          pendingChest={cur.pendingChest}
          onRevealSlot={(index) =>
            setCur((prev) =>
              applyProgress(prev, {
                type: "chest-reveal-slot",
                index,
                at: at + index + 1,
              }),
            )
          }
          onComplete={() =>
            setCur((prev) =>
              applyProgress(prev, { type: "chest-complete", at: at + 100 }),
            )
          }
        />
      </SettingsProvider>
    );
  }

  const openHost = document.createElement("div");
  document.body.append(openHost);
  const openRoot = createRoot(openHost);
  act(() => openRoot.render(<Harness />));
  await settle();
  check(
    openHost.querySelectorAll(".chest-digit-col").length === CHEST_DIGIT_COUNT,
    "ChestOpening renders 6 vertical single-digit columns embedded in the chest",
  );

  for (let i = 0; i < CHEST_DIGIT_COUNT; i += 1) {
    const btn = openHost.querySelector(`[data-slot-index="${i}"]`);
    act(() => btn?.click());
  }
  await settle(760);
  check(
    state.pendingChest?.revealed.every(Boolean) &&
      state.pendingChest?.granted !== null,
    "revealing all 6 single digits locks the combination and prepares the chest reward",
  );
  const repeatCheck = applyProgress(state, {
    type: "chest-reveal-slot",
    index: 5,
    at: at + 20,
  });
  check(repeatCheck === state, "digit reveal is idempotent (no double-credit)");

  const primedVault = openHost.querySelector('[data-testid="chest-vault"]');
  check(
    !!primedVault &&
      primedVault.getAttribute("role") === "button" &&
      !!openHost.querySelector(".chest-rarity-pill") &&
      !openHost.querySelector('[data-testid="chest-unlock-button"]') &&
      !openHost.querySelector('[data-testid="chest-reward-card"]'),
    "chest pauses at primed state after 6 digits, shows rarity immediately, and opens on direct chest click",
  );
  act(() => primedVault?.click());
  await settle(5400);

  const midReparse = parseAndRepairProgress(JSON.stringify(state));
  check(
    midReparse.repairs.length === 0 &&
      midReparse.progress.pendingChest?.revealed.every(Boolean) &&
      Boolean(midReparse.progress.pendingChest?.granted),
    "pending chest survives JSON save/reload roundtrip without repairs",
  );
  check(
    state.discovered.length === 0 && state.cycleEarnedEP === 0,
    "chest draw unlocks zero badges and never pads rebirth cycleEarnedEP",
  );

  const collectBtn = openHost.querySelector(".chest-collect-button");
  const rewardCard = openHost.querySelector(
    '[data-testid="chest-reward-card"]',
  );
  check(
    !!collectBtn &&
      !!rewardCard &&
      !!rewardCard.closest(".chest-vault .chest-reward-well") &&
      !openHost.querySelector(".chest-pity-badge"),
    "chest opens after suspense sequence, emerges reward card from inside .chest-vault, and shows Collect & close button",
  );
  act(() => collectBtn?.click());
  await settle();
  check(
    state.pendingChest === null &&
      state.chests.opened === 1 &&
      state.chests.spent === 500_000,
    "completing the chest clears pendingChest and logs lifetime stats",
  );

  const tally = tallyEntries(state.history);
  check(
    tally.rolls === 0 && tally.spent === 500_000,
    "history tally counts chest-open only in spent, leaving roll totals pure",
  );

  let upgradeState = {
    ...emptyProgress(),
    profile: { id: "p-upg", username: "vaulttester", createdAt: 1 },
    battlePass: {
      seasonId: "season-3",
      xp: 30 * 500,
      premium: true,
      claimed: [],
      overflow: 0,
      boosts: { banked: {}, active: [], lastBoughtAt: 0 },
      missions: {
        day: "",
        daily: [],
        rerolled: [],
        week: "",
        weekly: [],
        claimed: [],
      },
    },
  };
  const seededUpgrade = buildChestUpgrade("season-3", {
    level: 6,
    track: "free",
    startedAt: at,
    cryptoProvider: {
      getRandomValues(arr) {
        arr.fill(0);
        return arr;
      },
    },
  });
  upgradeState = applyProgress(upgradeState, {
    type: "claim-pass-reward",
    level: 6,
    track: "free",
    at,
    upgrade: seededUpgrade,
  });

  let openedFromUpgrade = null;
  function UpgradeHarness() {
    const [cur, setCur] = useState(upgradeState);
    upgradeState = cur;
    if (!cur.pendingChestUpgrade) return null;
    const finishUpgrade = (openNow) => {
      const finalId = cur.pendingChestUpgrade.finalChestId;
      setCur((prev) =>
        applyProgress(prev, {
          type: "chest-upgrade-complete",
          at: at + 250,
        }),
      );
      if (openNow) openedFromUpgrade = finalId;
    };
    return (
      <SettingsProvider>
        <ChestUpgrade
          pendingUpgrade={cur.pendingChestUpgrade}
          onTap={() =>
            setCur((prev) => applyProgress(prev, { type: "chest-upgrade-tap" }))
          }
          onOpenNow={() => finishUpgrade(true)}
          onBank={() => finishUpgrade(false)}
        />
      </SettingsProvider>
    );
  }

  const upgHost = document.createElement("div");
  document.body.append(upgHost);
  const upgRoot = createRoot(upgHost);
  act(() => upgRoot.render(<UpgradeHarness />));
  await settle();
  check(
    !!upgHost.querySelector(".chest-vault.chest-upgrade-vault") &&
      !upgHost.querySelector(".chest-upgrade-ladder") &&
      !upgHost.querySelector(".chest-upgrade-seal-slot") &&
      upgHost.querySelectorAll('[data-testid="chest-upgrade-dot"]').length ===
        CHEST_UPGRADE_CLICKS &&
      !upgHost.querySelector(".chest-mute-button") &&
      !openHost.querySelector(".chest-mute-button"),
    "ChestUpgrade renders only the 4 strike dots without ladder or seal cards, and zero mute/audio controls",
  );
  for (let i = 0; i < CHEST_UPGRADE_CLICKS; i += 1) {
    const vaultBtn = upgHost.querySelector(
      '[data-testid="chest-upgrade-button"]',
    );
    act(() => vaultBtn?.click());
  }
  await settle();
  const openChestNowBtn = upgHost.querySelector(
    ".chest-upgrade-actions .chest-collect-button",
  );
  check(
    upgradeState.pendingChestUpgrade?.clicks === CHEST_UPGRADE_CLICKS &&
      !!openChestNowBtn &&
      !!upgHost.querySelector(".chest-upgrade-actions .chest-bank-button"),
    "4 clicks on the upgrade vault reveal the Open now & Save to bank actions",
  );
  act(() => openChestNowBtn?.click());
  await settle();
  check(
    upgradeState.pendingChestUpgrade === null &&
      openedFromUpgrade === "chest-s3-epic" &&
      bankedChestCount(upgradeState.chests, "chest-s3-epic") === 1,
    "finishing ChestUpgrade banks the upgraded seasonal chest cleanly without crashing",
  );

  act(() => upgRoot.unmount());
  act(() => openRoot.unmount());

  const skillHost = document.createElement("div");
  document.body.append(skillHost);
  const skillRoot = createRoot(skillHost);
  act(() =>
    skillRoot.render(
      <SettingsProvider>
        <SkillBar
          progress={{
            ...emptyProgress(),
            profile: { id: "p-skill", username: "grouptester", createdAt: 1 },
            owned: ["skill-bay-1", "surge", "trail"],
            skills: ["surge", "trail"],
            equippedSkills: ["surge", "trail"],
          }}
        />
      </SettingsProvider>,
    ),
  );
  await settle();
  const quickGroupBtn = skillHost.querySelector(
    '[data-skill="surge"] .skill-tooltip-group-btn',
  );
  check(
    Boolean(quickGroupBtn) &&
      /Group with/i.test(quickGroupBtn?.textContent ?? ""),
    "SkillBar renders accessible touch/keyboard quick-group buttons",
  );
  act(() => quickGroupBtn?.click());
  await settle();
  check(
    skillHost.querySelectorAll(".skill-stack.is-custom-group").length === 1,
    "clicking a quick-group button creates a custom skill group without drag-and-drop",
  );
  act(() => skillRoot.unmount());

  return results;
}
