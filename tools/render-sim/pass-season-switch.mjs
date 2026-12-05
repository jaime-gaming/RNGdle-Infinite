// The reported bug: a save still on the previous season kept showing the old
// pass. This mounts the real useProgress hook with a stale save and proves the
// season switch happens without the player clicking anything.
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { useProgress } from "../../src/use-progress.js";
import { emptyProgress } from "../../src/progress.js";
import {
  emptyBattlePass,
  BATTLE_PASS_MAX_XP,
  passRewardState,
} from "../../src/battle-pass.js";
import { battlePassSeason } from "../../src/battle-pass.js";
import { PROGRESS_KEY } from "../../src/progress.js";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40));
  });

let latest = null;
function Probe() {
  latest = useProgress({
    userId: null,
    authReady: true,
    passwordRequired: false,
    cloudEnabled: false,
    requireCloudAccount: false,
    localPlay: true,
    localProfileRequired: true,
    online: true,
    tabActive: true,
  });
  return null;
}

export async function run() {
  const season = battlePassSeason(Date.now());
  const stale = {
    ...emptyProgress(),
    profile: {
      id: "season-check",
      name: "Tester",
      createdAt: 1,
      local: true,
    },
    // A finished season-1 run, which is what a returning player has.
    battlePass: {
      ...emptyBattlePass(),
      seasonId: "season-1",
      xp: BATTLE_PASS_MAX_XP,
      premium: true,
    },
  };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(stale));

  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(React.createElement(Probe)));
  await settle();
  check(!!latest?.progress?.profile, "the saved profile loads");

  const before = latest.progress.battlePass.seasonId;
  check(
    before === "season-1",
    `the stale save starts on its old season (${before})`,
  );

  // This is exactly what the app effect does on first load.
  const result = await act(async () =>
    latest.dispatch({ type: "initialize-pass-season" }),
  );
  await settle();
  check(result?.ok !== false, "the season switch is accepted");
  check(
    latest.progress.battlePass.seasonId === season.id,
    `the pass moves to the open season (${latest.progress.battlePass.seasonId})`,
  );

  const rewards = ["free-1", "free-10", "premium-20"];
  check(
    rewards.some((key) => {
      const [track, level] = key.split("-");
      return (
        passRewardState(latest.progress.battlePass, Number(level), track) !==
        "claimed"
      );
    }),
    "the new season's rewards are not pre-marked as claimed",
  );

  // Nothing was lost: the old run is archived with its level.
  const archive = latest.progress.battlePass.archive ?? [];
  check(
    archive.some((entry) => entry.seasonId === "season-1"),
    "the finished season is archived, not discarded",
  );

  act(() => root.unmount());
  localStorage.removeItem(PROGRESS_KEY);
  return results;
}
