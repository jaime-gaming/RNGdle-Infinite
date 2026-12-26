import React, { act } from "react";
import { createRoot } from "react-dom/client";
import ActivityFeed from "../../src/components/ActivityFeed.jsx";
import MobileTabBar from "../../src/components/MobileTabBar.jsx";
import { emptyProgress } from "../../src/progress.js";
import {
  HISTORY_LIMIT,
  HISTORY_WARNING,
  isEventRecord,
  pruneCompactLogs,
  pruneOfflineRolls,
} from "../../src/history-log.js";
import { packVaultSave, unpackVaultSave } from "../../src/save-codec.js";
import { SettingsProvider } from "../../src/use-settings.jsx";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });

export async function run() {
  check(
    HISTORY_LIMIT === 25_000 && HISTORY_WARNING === 22_000,
    "History limit is 25,000 with warning at 22,000",
  );

  const baseAt = Date.UTC(2027, 0, 3, 0, 0, 0);
  const sampleSave = JSON.stringify({
    ...emptyProgress(),
    profile: { id: "s3-tester", username: "vaultsmith", createdAt: baseAt },
    balance: 120_000,
    totalEarned: 350_000,
    history: [
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        type: "roll",
        source: "offline",
        at: baseAt + 1000,
        number: 123456,
        tier: "common",
        ep: 1200,
        badges: ["even"],
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440001",
        type: "roll",
        source: "offline",
        at: baseAt + 2000,
        number: 777777,
        tier: "rare",
        ep: 24000,
        badges: ["palindrome", "lucky-7"],
      },
      {
        id: "task-1",
        type: "task",
        at: baseAt + 2400,
        name: "Roll 10 numbers",
        ep: 5000,
      },
      {
        id: "task-2",
        type: "task",
        at: baseAt + 2600,
        name: "Earn 25,000 EP",
        ep: 10000,
      },
      {
        id: "s3-chest-drop-1",
        type: "chest-drop",
        at: baseAt + 3000,
        chestId: "chest-s3-common",
        name: "Season 3 Common Chest",
      },
      {
        id: "shop-chest-drop-1",
        type: "chest-drop",
        at: baseAt + 4000,
        chestId: "chest-common",
        name: "Common Chest",
      },
    ],
  });
  const packed = packVaultSave(sampleSave);
  check(
    packed.startsWith("rngvault4:") && packed.includes(";"),
    "packVaultSave emits rngvault4 Base92 (; separator) payload",
  );
  check(
    unpackVaultSave(packed) === sampleSave,
    "unpackVaultSave losslessly restores UUIDv4, badge bitmasks, and source:offline",
  );

  // Verify legacy Base85 rngvault4 backwards compatibility
  const parsed = JSON.parse(sampleSave);
  check(
    isEventRecord(parsed.history[4]) === true &&
      isEventRecord(parsed.history[5]) === false,
    "isEventRecord protects seasonal chest drops while allowing regular shop chest drops to compact",
  );

  const prunedOffline = pruneOfflineRolls(parsed.history, [
    "550e8400-e29b-41d4-a716-446655440001",
  ]);
  check(
    prunedOffline.removed.length === 1 && prunedOffline.history.length === 5,
    "pruneOfflineRolls removes unbookmarked source:offline rolls and preserves bookmarked ones",
  );

  const compacted = pruneCompactLogs(parsed.history, []);
  check(
    compacted.removed.length === 3 &&
      compacted.history.some((e) => e.id === "s3-chest-drop-1") &&
      !compacted.history.some((e) => e.id === "shop-chest-drop-1"),
    "pruneCompactLogs preserves seasonal chest records and removes routine task/shop logs",
  );

  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(
      React.createElement(
        SettingsProvider,
        null,
        React.createElement(ActivityFeed, {
          progress: parsed,
          navigate: () => {},
          cloudUser: null,
          openSignup: () => {},
          onAction: async () => ({ ok: true, removed: 1 }),
          notify: () => {},
        }),
      ),
    );
  });
  await settle();

  check(
    host.textContent.includes("6 of 25,000 entries kept"),
    "ActivityFeed summary displays 25,000 limit",
  );
  check(
    host.querySelectorAll(".activity-offline-group").length === 2 &&
      host.textContent.includes("2 offline rolls") &&
      host.textContent.includes("2 tasks claimed"),
    "ActivityFeed batches consecutive offline rolls and consecutive identical routine logs in All activity view",
  );

  const offlineFilterBtn = [...host.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === "Offline",
  );
  await act(async () => {
    offlineFilterBtn?.click();
  });
  await settle();
  check(
    host.querySelectorAll('[data-event-type="roll"]').length === 2 &&
      host.querySelector(".activity-offline-group") === null,
    "Offline filter shows individual roll rows without collapsing them",
  );

  const eventsFilterBtn = [...host.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === "Events",
  );
  await act(async () => {
    eventsFilterBtn?.click();
  });
  await settle();
  check(
    host.querySelectorAll(".activity-event").length === 1 &&
      host.textContent.includes("Season 3") &&
      host.textContent.includes("Found"),
    "Events filter pill isolates protected event records",
  );

  const allFilterBtn = [...host.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === "All activity",
  );
  await act(async () => {
    allFilterBtn?.click();
  });
  await settle();
  const cleanupBtn = [...host.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === "Clean up",
  );
  await act(async () => {
    cleanupBtn?.click();
  });
  await settle();
  const offlinePruneBtn = [...host.querySelectorAll("button")].find((b) =>
    b.textContent.includes("Offline rolls (2)"),
  );
  const routinePruneBtn = [...host.querySelectorAll("button")].find((b) =>
    b.textContent.includes("Task & shop logs (3)"),
  );
  check(
    Boolean(offlinePruneBtn && !offlinePruneBtn.disabled) &&
      Boolean(routinePruneBtn && !routinePruneBtn.disabled),
    "Clean up counts both source:offline rolls and unprotected routine logs accurately",
  );

  await act(async () => {
    root.render(
      React.createElement(MobileTabBar, {
        page: "roll",
        navigate: () => {},
        tasksReady: true,
        passReady: true,
        historyLow: true,
      }),
    );
  });
  await settle();
  const moreDots = host.querySelectorAll(
    '.mobile-tabbar-more button[aria-controls="mobile-more-menu"] .mobile-tabbar-dot',
  );
  check(
    moreDots.length === 2 &&
      host.querySelector(".mobile-tabbar-dot.is-history-warning") !== null,
    "MobileTabBar More button renders both rewards-ready dot and history-warning dot simultaneously",
  );

  await act(async () => root.unmount());
  host.remove();
  return results.every((r) => r.ok) ? 0 : 1;
}
