// Render checks for the pass page: the RNGmas season must be the one on screen,
// and claiming a reward must actually reach the reducer.
import assert from "node:assert/strict";
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import BattlePass from "../../src/components/BattlePass.jsx";
import {
  BATTLE_PASS_LEVELS,
  BPEP_PER_LEVEL,
  BATTLE_PASS_MAX_XP,
  battlePassSeason,
  emptyBattlePass,
  passRewardState,
} from "../../src/battle-pass.js";
import { applyProgress, emptyProgress } from "../../src/progress.js";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

function mount(element) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  return { root, host };
}

const SEASON_3_DAY = Date.UTC(2027, 0, 10, 12);
const profile = { id: "p1", username: "LuckyTester", createdAt: 1 };

export async function run() {
  const season = battlePassSeason(SEASON_3_DAY);
  check(
    season.id === "season-3" && season.active,
    "January 10, 2027 is in season 3",
  );

  const pass = {
    ...emptyBattlePass(),
    seasonId: season.id,
    xp: BPEP_PER_LEVEL * 3,
  };
  let action = null;
  const { root, host } = mount(
    <BattlePass
      progress={{
        ...emptyProgress(),
        profile,
        battlePass: pass,
        balance: 5_000_000,
        totalEarned: 5_000_000,
      }}
      now={SEASON_3_DAY}
      onAction={(next) => {
        action = next;
      }}
      notify={() => {}}
      navigate={() => {}}
    />,
  );
  await settle();

  const text = host.textContent ?? "";
  check(
    /Chests, Chests, Chests!/i.test(text),
    "the pass page names Season 3 Chests, Chests, Chests!",
  );
  check(!/First Light/i.test(text), "retired Season 1 name is absent");
  check(!/RNGmas 2026/i.test(text), "retired Season 2 name is absent");
  check(
    /six bonus Upgradable Season 3 Chests/i.test(text) &&
      /pass chests can also drop them/i.test(text),
    "Premium card and reward track header describe Season 3 bonus chests and aura drops",
  );

  const claim = [...host.querySelectorAll("button")].find((button) =>
    /^Claim( |$)/i.test(button.textContent?.trim() ?? ""),
  );
  check(!!claim, "a reached reward offers Claim");
  if (claim)
    act(() => {
      claim.click();
    });
  check(
    action?.type === "claim-pass-reward" ||
      action?.type === "claim-pass-target",
    `clicking Claim reaches the reducer (got ${action?.type ?? "nothing"})`,
  );

  act(() => root.unmount());

  // The reducer must accept the action the page produced.
  if (action) {
    const message = (next) => {
      try {
        applyProgress(
          { ...emptyProgress(), profile, battlePass: pass },
          { ...next, at: SEASON_3_DAY },
        );
        return "";
      } catch (error) {
        return error.message;
      }
    };
    check(message(action) === "", `the reducer accepts it: ${message(action)}`);
  }

  // The claim state that the button label depends on.
  check(
    passRewardState(pass, 1, "free") === "claimable",
    "level 1 free is claimable at 1,500 BPEP",
  );

  // Overflow copy must explain the ladder, not just the flat rate.
  const full = {
    ...emptyBattlePass(),
    seasonId: season.id,
    xp: BATTLE_PASS_MAX_XP,
    overflow: 140,
  };
  const overflow = mount(
    <BattlePass
      progress={{
        ...emptyProgress(),
        profile,
        battlePass: full,
        balance: 5_000_000,
        totalEarned: 5_000_000,
      }}
      now={SEASON_3_DAY}
      onAction={() => {}}
      notify={() => {}}
      navigate={() => {}}
    />,
  );
  await settle();
  // Past level 30 the rule is EP and nothing else, with no reward ladder.
  check(
    !overflow.host.querySelector('[data-testid="pass-overflow-ladder"]'),
    "there is no post-30 reward ladder any more",
  );
  const overflowText = overflow.host.textContent ?? "";
  check(
    /Level 30 & beyond/i.test(overflowText),
    "the panel explains Level 30 and beyond overflow",
  );
  check(
    /Season 3 Chest/i.test(overflowText),
    "the panel says overflow banks Season 3 Chests",
  );
  check(
    /500/.test(overflowText) && /140 \/ 500 BPEP/.test(overflowText),
    "the overflow progress toward the next Season 3 Chest is shown",
  );
  check(
    (
      overflow.host.querySelector('[data-testid="pass-overflow-banked"]')
        ?.textContent ?? ""
    ).includes("140"),
    "140 banked BPEP is shown",
  );
  for (const word of ["keepsake", "laurels", "crest"])
    check(
      !new RegExp(word, "i").test(overflowText),
      `no "${word}" reward language remains`,
    );
  act(() => overflow.root.unmount());

  const banked = mount(
    <BattlePass
      progress={{
        ...emptyProgress(),
        profile,
        battlePass: { ...full, overflow: 300 },
        balance: 5_000_000,
        totalEarned: 5_000_000,
      }}
      now={SEASON_3_DAY}
      onAction={() => {}}
      notify={() => {}}
      navigate={() => {}}
    />,
  );
  await settle();
  check(
    (
      banked.host.querySelector('[data-testid="pass-overflow-banked"]')
        ?.textContent ?? ""
    ).includes("300"),
    "a banked total updates with the save",
  );
  act(() => banked.root.unmount());

  check(BATTLE_PASS_LEVELS === 30, "the track is still 30 levels");

  return results;
}
