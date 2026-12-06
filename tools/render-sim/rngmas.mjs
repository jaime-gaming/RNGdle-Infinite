// Render checks for the RNGmas shelf, calendar and golem card.
import assert from "node:assert/strict";
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import {
  AdventTrail,
  GolemSmash,
  GiftMarket,
  AdventTree,
  RngmasEventNotice,
  WinterChapters,
} from "../../src/components/Rngmas.jsx";
import RngmasShelf from "../../src/components/Rngmas.jsx";
import RngmasAura from "../../src/components/RngmasAura.jsx";
import WinterTasks from "../../src/components/WinterTasks.jsx";
import RngmasDecor from "../../src/components/RngmasDecor.jsx";
import { RNGMAS_WEEKS, emptyRngmas } from "../../src/rngmas.js";
import { applyProgress, emptyProgress } from "../../src/progress.js";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

function mount(element) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  return { root, host };
}

const SEASON = Date.UTC(2026, 11, 10, 12);

export async function run() {
  const profile = { id: "p1", username: "LuckyTester", createdAt: 1 };
  const progress = (extra = {}) => ({
    profile,
    balance: 1_000_000,
    owned: [],
    history: [],
    rngmas: emptyRngmas(),
    ...extra,
  });
  const status = {
    active: true,
    upcoming: false,
    over: false,
    shown: true,
    now: SEASON,
    endsInMs: 3600000,
    startsInMs: 0,
    week: RNGMAS_WEEKS[1],
  };

  {
    const { root, host } = mount(
      <AdventTrail
        record={progress().rngmas}
        status={status}
        onClaim={() => {}}
        pending={false}
      />,
    );
    await settle();
    const doors = host.querySelectorAll(".advent-door-card");
    check(doors.length === 24, "the calendar shows 24 doors");
    check(
      host.querySelectorAll(".advent-star").length === 1,
      "the Christmas star is on the calendar",
    );
    const open = [...doors].filter((door) => !door.disabled);
    check(open.length === 1, "only today is claimable");
    check(
      open.every((door) =>
        /Advent door 10,/.test(door.getAttribute("aria-label") ?? ""),
      ),
      "the only open door is day 10",
    );
    act(() => root.unmount());
  }

  {
    let claimed = 0;
    const { root, host } = mount(
      <AdventTrail
        record={progress().rngmas}
        status={status}
        onClaim={(day) => {
          claimed += day;
        }}
        pending={false}
      />,
    );
    await settle();
    const door = [...host.querySelectorAll(".advent-door-card")].find(
      (entry) => !entry.disabled,
    );
    act(() => door.click());
    check(claimed === 10, "clicking an open door claims it");
    act(() => root.unmount());
  }

  {
    let prepared = 0;
    const { root, host } = mount(
      <GolemSmash
        progress={progress()}
        status={{
          ...status,
          now: Date.UTC(2026, 11, 2),
          week: RNGMAS_WEEKS[0],
        }}
        onSmash={() => prepared++}
        pending={false}
      />,
    );
    await settle();
    check(
      host.textContent.includes("25,000,000"),
      "golem damage target is explicit",
    );
    const button = [...host.querySelectorAll("button")].find((node) =>
      node.textContent.includes("Roll strike"),
    );
    check(
      Boolean(button) && !button.disabled,
      "a paid strike can be rolled here",
    );
    act(() => button.click());
    check(prepared === 1, "the paid roll is wired");
    act(() => root.unmount());
  }
  for (const week of RNGMAS_WEEKS.slice(1)) {
    const { root, host } = mount(
      <GolemSmash
        progress={progress()}
        status={{ ...status, now: week.start + 1000, week }}
        pending={false}
        onAction={() => {}}
      />,
    );
    await settle();
    check(
      Boolean(host.querySelector(".winter-roll-challenge progress")),
      `${week.name} shows a real roll challenge`,
    );
    check(
      !host.querySelector(".winter-game"),
      `${week.name} has no separate minigame`,
    );
    act(() => root.unmount());
  }

  {
    history.replaceState({}, "", "/tasks?event=rngmas&week=hollow");
    const actions = [];
    const notices = [];
    const { root, host } = mount(
      <WinterTasks
        progress={progress()}
        status={{
          ...status,
          now: RNGMAS_WEEKS[0].start + 1000,
          week: RNGMAS_WEEKS[0],
          start: RNGMAS_WEEKS[0].start,
          end: RNGMAS_WEEKS[4].end,
        }}
        canRoll
        onAction={async (action) => {
          actions.push(action);
          return action.type === "draw"
            ? { ok: false, message: "Roll unavailable." }
            : { ok: true };
        }}
        notify={(notice) => notices.push(notice)}
      />,
    );
    await settle();
    const strike = [...host.querySelectorAll("button")].find((node) =>
      node.textContent.includes("Roll strike"),
    );
    check(strike && !strike.disabled, "Tasks offers the paid golem roll");
    await act(async () => {
      strike.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    check(
      actions.length === 2 &&
        actions[0].type === "golem-smash" &&
        actions[0].quantity === 1 &&
        actions[1].type === "draw",
      "Tasks pays once before invoking the normal draw",
    );
    check(
      notices.some((notice) => /strike remains prepared/.test(notice.text)),
      "a failed draw tells players their paid strike is retained",
    );
    act(() => root.unmount());
    history.replaceState({}, "", "/");
  }

  {
    const state = progress();
    state.rngmas.golems.ember.defeated = true;
    const { root, host } = mount(
      <GolemSmash progress={state} status={status} pending={false} />,
    );
    await settle();
    check(
      host.textContent.includes("In your collection"),
      "claimed activity shows its receipt",
    );
    check(
      host.textContent.includes("Emberlight"),
      "the reward is named before and after collection",
    );
    act(() => root.unmount());
  }

  {
    const { root, host } = mount(
      <WinterChapters
        progress={progress()}
        status={status}
        onAction={() => {}}
      />,
    );
    await settle();
    check(
      host.querySelectorAll(".winter-chapter-card").length === 5,
      "the season lists five chapter destinations",
    );
    act(() => root.unmount());
  }

  for (const week of RNGMAS_WEEKS) {
    const { root, host } = mount(
      <WinterChapters
        progress={progress()}
        status={{ ...status, now: week.start + 1000, week }}
        selectedWeek={week.id}
        onAction={() => {}}
        onSelectWeek={() => {}}
      />,
    );
    await settle();
    check(
      host.querySelector(`.winter-chapter-page[data-scene="${week.id}"]`) !==
        null,
      `${week.name} has its own themed page`,
    );
    check(
      host.textContent.includes(week.name),
      `${week.name} retains its activity`,
    );
    act(() => root.unmount());
  }

  {
    history.replaceState({}, "", "/tasks?event=rngmas");
    const { root, host } = mount(
      <WinterTasks
        progress={progress()}
        status={{
          ...status,
          start: RNGMAS_WEEKS[0].start,
          end: RNGMAS_WEEKS[4].end,
        }}
        onAction={async () => ({ ok: true })}
      />,
    );
    await settle();
    act(() =>
      [...host.querySelectorAll("button")]
        .find((button) => button.textContent === "Weekly chapters")
        .click(),
    );
    await settle();
    act(() =>
      host.querySelector('[data-scene="frost"].winter-chapter-card').click(),
    );
    await settle();
    check(
      location.search.includes("week=frost"),
      "opening a chapter updates its shareable URL",
    );
    check(
      host.querySelector('.winter-chapter-page[data-scene="frost"]') !== null,
      "the chapter page opens from its card",
    );
    check(
      host.textContent.includes("Also happening this week"),
      "the page lists overlapping mini-events",
    );
    act(() => host.querySelector(".winter-chapter-back").click());
    await settle();
    check(
      !location.search.includes("week="),
      "the chapter back button returns to the itinerary",
    );
    act(() => root.unmount());
    history.replaceState({}, "", "/");
  }

  {
    const { root, host } = mount(
      <RngmasEventNotice progress={progress()} onOpenShelf={() => {}} />,
    );
    await settle();
    check(
      host.querySelector('[data-testid="rngmas-event-button"]') !== null,
      "the event banner renders outside the season",
    );
    act(() => root.unmount());
  }

  {
    const { root, host } = mount(<RngmasAura aura="rngmas-star" />);
    await settle();
    const aura = host.querySelector(".rngmas-aura");
    check(Boolean(aura), "a winter aura draws its ornament");
    check(
      aura?.querySelectorAll(".aura-seal").length === 1 &&
        aura?.querySelectorAll(".aura-filigree").length === 1,
      "the winter aura has a seal and filigree",
    );
    check(
      aura?.querySelectorAll(".aura-crest").length === 1 &&
        aura?.querySelectorAll(".aura-guardian").length === 2,
      "the winter aura has a crest and two guardians",
    );
    check(
      aura?.querySelectorAll(".aura-motes i").length === 8,
      "the winter aura has eight motes",
    );
    act(() => root.unmount());
  }

  {
    const { root, host } = mount(<RngmasAura aura="jack-o-glow" />);
    await settle();
    check(
      host.querySelector(".rngmas-aura") === null,
      "other events keep their own aura art",
    );
    act(() => root.unmount());
  }

  {
    const { root, host } = mount(
      <RngmasDecor
        status={{
          active: true,
          shown: true,
          over: false,
          now: SEASON,
        }}
      />,
    );
    await settle();
    const decor = host.querySelector(".rngmas-decor");
    check(Boolean(decor), "the snow decoration layer renders");
    check(
      decor?.querySelectorAll(".rngmas-snowfield i").length === 22,
      "the snow field has its flakes",
    );
    check(
      decor?.querySelectorAll(".rngmas-snowbank").length === 2,
      "both snow banks are drawn",
    );
    check(
      decor?.querySelectorAll(".rngmas-pine, .rngmas-gift, .rngmas-bell")
        .length >= 5,
      "the side ornaments are drawn",
    );
    act(() => root.unmount());
  }

  {
    const winterProgress = progress();
    winterProgress.rngmas.snowcoins = 50;
    const actions = [];
    const marketStatus = { ...status, week: RNGMAS_WEEKS[2] };
    const { root, host } = mount(
      <GiftMarket
        progress={winterProgress}
        status={marketStatus}
        pending={false}
        onAction={(action) => actions.push(action)}
      />,
    );
    await settle();
    const buy = [...host.querySelectorAll("button")].find((button) =>
      button.textContent.includes("Spark Injector ×1"),
    );
    check(
      Boolean(buy) && !buy.disabled,
      "an affordable market stall can be purchased",
    );
    act(() => buy.click());
    check(
      actions[0]?.type === "winter-market-buy" &&
        actions[0]?.id === "snow-spark",
      "market purchase dispatches the correct action",
    );
    const exchange = [...host.querySelectorAll("button")].find(
      (button) => button.textContent === "Exchange EP for Snowcoins",
    );
    check(
      Boolean(exchange) && !exchange.disabled,
      "exchange is available during its window",
    );
    act(() => exchange.click());
    check(
      actions[1]?.type === "winter-exchange" && actions[1]?.amount === 1,
      "exchange dispatches the selected amount",
    );
    act(() =>
      root.render(
        <GiftMarket
          progress={winterProgress}
          status={{
            ...marketStatus,
            active: false,
            upcoming: true,
            week: null,
          }}
          pending={false}
          onAction={() => {}}
        />,
      ),
    );
    check(
      [...host.querySelectorAll(".rngmas-gift-item button")].every(
        (button) => button.disabled,
      ),
      "market remains closed during preview",
    );
    check(
      host.querySelector(".rngmas-exchange-control button").disabled,
      "exchange remains closed during preview",
    );
    act(() => root.unmount());
  }
  {
    const { root, host } = mount(
      <AdventTree
        record={progress().rngmas}
        status={status}
        pending={false}
        onClaim={() => {}}
      />,
    );
    await settle();
    check(
      host.querySelectorAll(".rngmas-ornament").length === 24,
      "the shop tree has 24 accessible daily ornaments",
    );
    check(
      host.querySelectorAll(".rngmas-ornament:not(:disabled)").length === 1,
      "the shop tree only enables today's ornament",
    );
    act(() => root.unmount());
  }

  {
    const { root, host } = mount(
      <RngmasShelf
        progress={progress()}
        onAction={async () => ({ ok: true })}
      />,
    );
    await settle();
    check(
      Boolean(host.querySelector(".winter-village-header h1")),
      "Shop shares the village header",
    );
    check(
      Boolean(host.querySelector(".winter-event-guide")),
      "Shop includes the beginner guide",
    );
    check(
      host.querySelectorAll(".rngmas-ornament").length === 24,
      "Shop opens on the Advent tree",
    );
    const button = (text) =>
      [...host.querySelectorAll(".winter-shop-tabs button")].find(
        (entry) => entry.textContent === text,
      );
    act(() => button("Rewards").click());
    check(
      Boolean(host.querySelector(".festival-collection")),
      "Shop can display the winter collection",
    );
    act(() => button("Market & exchange").click());
    check(
      Boolean(host.querySelector(".rngmas-gift-market")),
      "Shop can display the market and exchange",
    );
    act(() => root.unmount());
  }

  {
    // Daily warm-up: three tasks, one open door, and a claim that reaches the
    // reducer through the same action channel as every other winter claim.
    const actions = [];
    const { root, host } = mount(
      <WinterTasks
        progress={progress()}
        status={status}
        onAction={async (action) => {
          actions.push(action);
          return { ok: true };
        }}
        notify={() => {}}
      />,
    );
    await settle();
    const panel = host.querySelector('[data-testid="winter-daily-tasks"]');
    check(Boolean(panel), "Tasks shows today's daily warm-up");
    check(
      panel.querySelectorAll("li").length === 3,
      "the daily warm-up holds three tasks",
    );
    check(
      panel.querySelectorAll("progress").length === 3,
      "each daily task shows its own progress bar",
    );
    const collect = [...panel.querySelectorAll("button")].find(
      (node) =>
        node.textContent === "Not yet" || node.textContent === "Collect",
    );
    check(
      Boolean(collect) && collect.disabled,
      "an unfinished daily task cannot be collected",
    );
    check(
      /midnight UTC/i.test(panel.textContent),
      "the daily panel explains its UTC reset",
    );
    act(() => root.unmount());
  }

  {
    // Ornament track: four stops, derived from the lit count only.
    const state = progress();
    state.rngmas.claimed = [1, 2, 3, 4, 5, 6, 7];
    const { root, host } = mount(
      <AdventTree
        record={state.rngmas}
        status={status}
        onClaim={() => {}}
        pending={false}
        onMilestone={() => true}
      />,
    );
    await settle();
    const track = host.querySelector('[data-testid="ornament-track"]');
    check(Boolean(track), "the Advent tree shows the ornament track");
    check(
      track.querySelectorAll("li").length === 4,
      "the ornament track has four paid stops",
    );
    check(
      /7\s*\/ 24 lit/.test(track.textContent.replace(/\s+/g, " ")),
      "the track counts the lit ornaments",
    );
    const ready = track.querySelector('li[data-ready="true"]');
    check(Boolean(ready), "a reached milestone is marked ready");
    check(
      [...track.querySelectorAll("button")].every((node) =>
        /Collected|Collect|left/.test(node.textContent),
      ),
      "every stop shows either a claim or its remaining lights",
    );
    const pending = mount(
      <AdventTree
        record={state.rngmas}
        status={status}
        onClaim={() => {}}
        pending={false}
        onMilestone={() => true}
      />,
    );
    check(
      !host.querySelector(
        '[data-testid="ornament-track"] .rngmas-unlock-toast',
      ),
      "the track does not invent an unlock toast before a claim",
    );
    act(() => pending.root.unmount());
    act(() => root.unmount());
  }

  const failed = results.filter((entry) => !entry.ok);
  assert.equal(failed.length, 0, `${failed.length} RNGmas check(s) failed`);
}
