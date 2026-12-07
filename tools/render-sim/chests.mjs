import fs from "node:fs";
import path from "node:path";
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import ChestsShelf from "../../src/components/ChestsShelf.jsx";
import ChestOpening from "../../src/components/ChestOpening.jsx";
import {
  CHESTS,
  CHEST_SLOT_COUNT,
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
      ev.expectedRatio > 0.75 &&
        ev.expectedRatio < 0.95 &&
        ev.directEpRatio < 0.85,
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
  act(() =>
    shelfRoot.render(
      <SettingsProvider>
        <ChestsShelf
          balance={500_000}
          owned={[]}
          chestStats={{ opened: 0, spent: 0, byTier: {} }}
          hasProfile
          onOpenChest={(id) => {
            chosen = id;
          }}
          onRequestProfile={() => {}}
        />
      </SettingsProvider>,
    ),
  );
  await settle();
  check(
    shelfHost.querySelectorAll(".chest-card").length === 5,
    "ChestsShelf renders all 5 chest cards",
  );
  const oddsBtn = shelfHost.querySelector(".chest-odds-toggle");
  act(() => oddsBtn?.click());
  await settle();
  check(
    !!shelfHost.querySelector(".chest-odds-list"),
    "expanding rarity odds reveals conditional tier probabilities",
  );
  const rareBuy = shelfHost.querySelector(
    '[data-chest-id="chest-rare"] .chest-buy-button',
  );
  act(() => rareBuy?.click());
  check(chosen === "chest-rare", "clicking Open triggers chest purchase");
  act(() => shelfRoot.unmount());

  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: { id: "p-chest", username: "vaulttester", createdAt: 1 },
    balance: 1_000_000,
    totalEarned: 1_000_000,
    discovered: [],
  };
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
    state.balance === 625_000 && state.pendingChest?.slots.length === 6,
    "buying Rare Chest deducts 375,000 EP and stores 6 pending slots",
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
  await settle(420);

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
  check(!!collectBtn, "Collect & return button appears once all 6 slots open");
  act(() => collectBtn?.click());
  await settle();
  check(
    state.pendingChest === null &&
      state.chests.opened === 1 &&
      state.chests.spent === 375_000,
    "completing the chest clears pendingChest and logs lifetime stats",
  );

  const tally = tallyEntries(state.history);
  check(
    tally.rolls === 0 && tally.spent === 375_000,
    "history tally counts chest-open only in spent, leaving roll totals pure",
  );

  act(() => openRoot.unmount());
  return results;
}
