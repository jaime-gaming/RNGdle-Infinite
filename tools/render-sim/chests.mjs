import fs from "node:fs";
import path from "node:path";
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import ChestOddsPage from "../../src/components/ChestOddsPage.jsx";
import ChestsShelf from "../../src/components/ChestsShelf.jsx";
import ChestOpening from "../../src/components/ChestOpening.jsx";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_REWARD_TIERS,
  CHEST_SLOT_COUNT,
  addBankedChests,
  bankedChestCount,
  buildChestSlots,
  chestExpectedValue,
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
  check(CHESTS.length === 5, "five compact chest rarities are registered");
  for (const chest of CHESTS) {
    const ev = chestExpectedValue(chest);
    check(
      ev.expectedRatio >= 0.52 &&
        ev.expectedRatio <= 0.68 &&
        ev.directEpRatio <= 0.56,
      `${chest.id} EV ratio stays balanced (${ev.expectedRatio} total, ${ev.directEpRatio} direct EP)`,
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
          chestStats={{ opened: 0, spent: 0, byTier: {}, banked: {} }}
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
    "ChestsShelf renders all 5 chest cards in native .shop-card markup",
  );
  check(
    !/\b6\s+rolls\b/i.test(shelfHost.textContent ?? ""),
    "ChestsShelf omits '6 rolls' copy",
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
        <ChestOddsPage
          owned={["chest-brass"]}
          chestStats={{
            opened: 1,
            spent: 125_000,
            byTier: { common: 1 },
            banked: { "chest-common": 2 },
          }}
          onBack={() => {}}
        />
      </SettingsProvider>,
    ),
  );
  await settle();
  check(
    shelfHost.querySelectorAll("[data-odds-tier]").length ===
      CHEST_REWARD_TIERS.length &&
      shelfHost.querySelectorAll("[data-odds-aura]").length ===
        CHEST_AURAS.length,
    "ChestOddsPage lists all reward tiers and exclusive vault auras",
  );
  act(() => shelfRoot.unmount());

  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: { id: "p-chest", username: "vaulttester", createdAt: 1 },
    balance: 1_000_000,
    totalEarned: 1_000_000,
    discovered: [],
    chests: addBankedChests(undefined, "chest-common", 1),
  };
  const freeSlots = buildChestSlots(
    "chest-common",
    table.drawForMinTier("common", CHEST_SLOT_COUNT),
    { owned: [], pets: [], passActive: true },
  );
  const freeOpened = applyProgress(state, {
    type: "chest-buy",
    id: "chest:free-1",
    chestId: "chest-common",
    useBanked: true,
    at,
    slots: freeSlots,
  });
  check(
    freeOpened.balance === 1_000_000 &&
      freeOpened.pendingChest?.price === 0 &&
      bankedChestCount(freeOpened.chests, "chest-common") === 0,
    "banked free chest opens at 0 EP and consumes 1 banked count",
  );
  const drawn = table.drawForMinTier("rare", CHEST_SLOT_COUNT);
  const slots = buildChestSlots("chest-rare", drawn, {
    owned: state.owned,
    pets: state.pets,
    passActive: true,
  });
  state = applyProgress(state, {
    type: "chest-buy",
    id: "chest:test-1",
    chestId: "chest-rare",
    at,
    slots,
  });
  check(
    state.balance === 520_000 && state.pendingChest?.slots.length === 6,
    "buying Rare Chest deducts 480,000 EP and stores 6 pending slots",
  );

  let badBuyRejected = false;
  try {
    applyProgress(state, {
      type: "chest-buy",
      id: "chest:test-2",
      chestId: "chest-common",
      at,
      slots: buildChestSlots(
        "chest-common",
        table.drawForMinTier("common", 6),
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
    openHost.querySelectorAll(".chest-slot").length === 6,
    "ChestOpening renders 6 clickable rectangular slots",
  );

  for (let i = 0; i < 6; i += 1) {
    const btn = openHost.querySelector(`[data-slot-index="${i}"]`);
    act(() => btn?.click());
    const afterRepeat = applyProgress(state, {
      type: "chest-reveal-slot",
      index: i,
      at: at + i + 1,
    });
    check(
      afterRepeat === state,
      `slot ${i + 1} reveal is idempotent (no double-credit)`,
    );
  }
  await settle(1350);

  const midReparse = parseAndRepairProgress(JSON.stringify(state));
  check(
    midReparse.repairs.length === 0 &&
      midReparse.progress.pendingChest?.slots.every((s) => s.revealed),
    "pending chest survives JSON save/reload roundtrip without repairs",
  );
  check(
    state.discovered.length === 0 && state.cycleEarnedEP === 0,
    "chest rolls unlock zero badges and never pad rebirth cycleEarnedEP",
  );

  const collectBtn = openHost.querySelector(".chest-collect-button");
  check(!!collectBtn, "Collect & close button appears once all 6 slots open");
  act(() => collectBtn?.click());
  await settle();
  check(
    state.pendingChest === null &&
      state.chests.opened === 1 &&
      state.chests.spent === 480_000,
    "completing the chest clears pendingChest and logs lifetime stats",
  );

  const tally = tallyEntries(state.history);
  check(
    tally.rolls === 0 && tally.spent === 480_000,
    "history tally counts chest-open only in spent, leaving roll totals pure",
  );

  act(() => openRoot.unmount());
  return results;
}
