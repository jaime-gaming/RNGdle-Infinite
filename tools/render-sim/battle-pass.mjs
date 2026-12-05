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
  PASS_OVERFLOW_MILESTONES,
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

const RNGMAS = Date.UTC(2026, 11, 10, 12);
const profile = { id: "p1", username: "LuckyTester", createdAt: 1 };

export async function run() {
  const season = battlePassSeason(RNGMAS);
  check(
    season.id === "season-2" && season.active,
    "December 10 is in season 2",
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
      now={RNGMAS}
      onAction={(next) => {
        action = next;
      }}
      notify={() => {}}
      navigate={() => {}}
    />,
  );
  await settle();

  const text = host.textContent ?? "";
  check(/RNGmas 2026/i.test(text), "the pass page names the RNGmas season");
  check(!/First Light/i.test(text), "the retired season name is absent");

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
          { ...next, at: RNGMAS },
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
      now={RNGMAS}
      onAction={() => {}}
      notify={() => {}}
      navigate={() => {}}
    />,
  );
  await settle();
  const ladder = overflow.host.querySelector(
    '[data-testid="pass-overflow-ladder"]',
  );
  check(!!ladder, "the post-30 ladder is rendered");
  check(
    ladder?.querySelectorAll("li").length === PASS_OVERFLOW_MILESTONES.length,
    "the ladder lists every milestone",
  );
  const progressCopy =
    overflow.host.querySelector('[data-testid="pass-overflow-progress"]')
      ?.textContent ?? "";
  check(
    /BPEP banked/.test(progressCopy) && /to go for/.test(progressCopy),
    "the ladder shows what is banked and what is next",
  );
  check(
    /Example:/.test(overflow.host.textContent ?? ""),
    "the overflow note explains the flat conversion with an example",
  );
  check(
    ladder?.querySelector(".is-reached") === null,
    "140 banked BPEP has not reached the first milestone",
  );
  act(() => overflow.root.unmount());

  const reached = mount(
    <BattlePass
      progress={{
        ...emptyProgress(),
        profile,
        battlePass: { ...full, overflow: 300 },
        balance: 5_000_000,
        totalEarned: 5_000_000,
      }}
      now={RNGMAS}
      onAction={() => {}}
      notify={() => {}}
      navigate={() => {}}
    />,
  );
  await settle();
  check(
    reached.host.querySelectorAll(
      '[data-testid="pass-overflow-ladder"] .is-reached',
    ).length === 2,
    "300 banked BPEP shows two milestones reached",
  );
  act(() => reached.root.unmount());

  check(BATTLE_PASS_LEVELS === 30, "the track is still 30 levels");

  return results;
}
