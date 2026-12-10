import React, { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRightLeft,
  ArrowUpToLine,
  Trash2,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCheck,
  CircleDot,
  Clover,
  Coins,
  Copy,
  Crosshair,
  Crown,
  Dices,
  Gem,
  Gift,
  Hash,
  Layers,
  ListChecks,
  Medal,
  PawPrint,
  Sparkles,
  Ticket,
  Timer,
  TrendingUp,
  Zap,
} from "lucide-react";
import { ChestMark } from "./game-icons.jsx";
import {
  BATTLE_PASS_LEVELS,
  PASS_ACTIVE,
  PASS_CADENCES,
  PASS_DAILY_REROLLS,
  activePassMissions,
  battlePassSeason,
  passDateLabel,
  passLevelForXp,
  passBoostById,
  passMissionProgress,
  passNextReset,
} from "../battle-pass.js";
import {
  CADENCE_NAME,
  LIST_BONUS,
  SKIP_WINDOW_LIMIT,
  SKIP_WINDOW_MS,
  TASK_CADENCES,
  activeTasks,
  canSkipCadence,
  listBonusState,
  nextReset,
  nextSkipCandidates,
  skipStatus,
  taskById,
  taskProgress,
  taskSummary,
  waitText,
} from "../tasks.js";
import { formatEP } from "../roll-data.js";
import "../tasks.css";

function resetCountdown(ms) {
  return waitText(ms);
}

const KIND = {
  rolls: { name: "Volume", icon: Dices },
  uncommon: { name: "Rarity", icon: Sparkles },
  rare: { name: "Rarity", icon: Sparkles },
  epic: { name: "Rarity", icon: Gem },
  mythic: { name: "Rarity", icon: Crown },
  multi: { name: "Draw", icon: Layers },
  discovered: { name: "Badges", icon: Medal },
  peakBadges: { name: "Badges", icon: BadgeCheck },
  banked: { name: "Income", icon: Coins },
  peakEP: { name: "Big roll", icon: TrendingUp },
  skills: { name: "Skills", icon: Zap },
  pets: { name: "Companion", icon: PawPrint },
  anomaly: { name: "Rarity", icon: Sparkles },
  trash: { name: "Bad luck", icon: Trash2 },
  high: { name: "High roll", icon: ArrowUpToLine },
  low: { name: "Low roll", icon: ArrowDownToLine },
  low1k: { name: "Low roll", icon: ArrowDownToLine },
  badges: { name: "Badges", icon: Medal },
  even: { name: "Parity", icon: Hash },
  odd: { name: "Parity", icon: Hash },
  lucky7: { name: "Pattern", icon: Clover },
  doubles: { name: "Pattern", icon: Copy },
  round: { name: "Pattern", icon: CircleDot },
  midpoint: { name: "Mid range", icon: Crosshair },
  chests: { name: "Chests", icon: ChestMark },
};

const count = (n) => n.toLocaleString("en-US");

const PASS_SECTION_NAME = {
  daily: "Daily pass missions",
  weekly: "Weekly pass missions",
  season: "Season milestones",
};

export default function Tasks({
  progress,
  cloudUser = false,
  now,
  onAction,
  notify,
  openSignup,
  canRoll = false,
  navigate,
}) {
  const [pending, setPending] = useState("");
  const [confirming, setConfirming] = useState("");
  const [activeView, setActiveView] = useState("regular");
  const summary = taskSummary(progress.tasks, now);
  const pass = progress.battlePass ?? null;
  const passSeason = battlePassSeason(now);
  const passLive = passSeason.active;
  const passSynced = Boolean(pass?.seasonId && pass.seasonId === passSeason.id);
  const effectivePass = passSynced ? pass : {};
  const passLevel = passSynced ? passLevelForXp(pass?.xp ?? 0) : 0;
  const passSections = PASS_CADENCES.map((cadence) => {
    const missions = activePassMissions(effectivePass, cadence, now);
    return {
      cadence,
      missions: missions.map((mission) => ({
        mission,
        ...passMissionProgress(effectivePass, mission, now),
      })),
      rerolls: effectivePass?.missions?.[cadence]?.rerolls ?? 0,
      reset: passNextReset(cadence, now) - now,
    };
  });
  const passReady =
    passLive && passSynced
      ? passSections.reduce(
          (total, section) =>
            total +
            section.missions.filter((view) => view.state === "claimable")
              .length,
          0,
        )
      : 0;
  const skips = skipStatus(progress.tasks, now);
  const skipWindowDays = SKIP_WINDOW_MS / 86400000;
  const skipsFull = skips.tokens >= skips.limit;
  const skipNote = skipsFull
    ? "Full. Use one to swap a task (15m cooldown per list)."
    : skips.waitMs > 0
      ? skips.waitReason === "window"
        ? `${skipWindowDays}-day limit · next in ${waitText(skips.waitMs)}`
        : `Next purchase in ${waitText(skips.waitMs)}`
      : `${skips.windowRemaining} of ${SKIP_WINDOW_LIMIT} left in ${skipWindowDays}-day window · 15m swap cooldown`;

  useEffect(() => {
    setConfirming("");
  }, [activeView]);

  useEffect(() => {
    if (!confirming) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setConfirming("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  const lists = TASK_CADENCES.map((cadence) => {
    const tasks = activeTasks(progress.tasks, cadence, now);
    const views = tasks.map((task) => ({
      task,
      ...taskProgress(progress.tasks, task, now),
    }));
    const ready = views.filter((view) => view.state === "claimable");
    const bonus = listBonusState(progress.tasks, cadence, now);
    return {
      cadence,
      views,
      ready,
      readyEP: ready.reduce((sum, view) => sum + view.task.reward, 0),
      bonus,
      reset: nextReset(cadence, now) - now,
    };
  });
  const guestHasTaskProgress = lists.some(
    (list) =>
      list.views.some((view) => view.count > 0 || view.state !== "open") ||
      list.bonus.done > 0 ||
      list.bonus.state !== "open",
  );
  const readyEP = lists.reduce(
    (sum, list) =>
      sum +
      list.readyEP +
      (list.bonus.state === "claimable" ? list.bonus.reward : 0),
    0,
  );
  const busy = !!pending;

  async function claim(list, task) {
    const finishes =
      list.bonus.state === "open" && list.bonus.done + 1 === list.bonus.total;
    setPending(task.id);
    const outcome = await onAction?.({ type: "claim-task", id: task.id });
    setPending("");
    if (outcome?.ok) {
      notify?.({
        kind: "reward",
        title: `+${formatEP(task.reward)} EP`,
        text: task.title,
      });
      if (finishes)
        notify?.({
          kind: "milestone",
          title: `${CADENCE_NAME[task.cadence]} list complete`,
          text: `+${formatEP(LIST_BONUS[task.cadence])} EP list bonus ready to collect.`,
        });
    } else
      notify?.({
        kind: "error",
        text: outcome?.message ?? "That task could not be claimed.",
      });
  }

  async function collect(list) {
    setPending(`bonus-${list.cadence}`);
    const outcome = await onAction?.({
      type: "collect-list-bonus",
      cadence: list.cadence,
    });
    setPending("");
    if (outcome?.ok)
      notify?.({
        kind: "reward",
        title: `+${formatEP(LIST_BONUS[list.cadence])} EP`,
        text: `${CADENCE_NAME[list.cadence]} list bonus collected.`,
      });
    else
      notify?.({
        kind: "error",
        text: outcome?.message ?? "The list bonus could not be collected yet.",
      });
  }

  async function skip(task) {
    const candidates = nextSkipCandidates(progress.tasks, task.cadence, now);
    const predictedId =
      candidates.find((id) => taskById(id)?.metric !== task.metric) ??
      candidates[0];
    const incomingTitle = predictedId ? taskById(predictedId)?.title : null;
    setConfirming("");
    setPending(task.id);
    const outcome = await onAction?.({ type: "skip-task", id: task.id });
    setPending("");
    if (outcome?.ok)
      notify?.({
        kind: "done",
        title: "Task Skip used",
        text: incomingTitle
          ? `${task.title} swapped for ${incomingTitle}.`
          : `${task.title} is swapped out. The new task is on your list.`,
      });
    else
      notify?.({
        kind: "error",
        text: outcome?.message ?? "That task could not be skipped.",
      });
  }

  async function claimPass(mission) {
    setPending(`pass-${mission.id}`);
    const outcome = await onAction?.({
      type: "claim-pass-mission",
      id: mission.id,
    });
    setPending("");
    if (outcome?.ok)
      notify?.({
        kind: "reward",
        title: `+${count(mission.reward)} BPEP`,
        text: mission.title,
      });
    else
      notify?.({
        kind: "error",
        text: outcome?.message ?? "That pass mission could not be claimed.",
      });
  }

  async function swapPass(mission) {
    setPending(`pass-${mission.id}`);
    const outcome = await onAction?.({
      type: "reroll-pass-mission",
      id: mission.id,
    });
    setPending("");
    if (outcome?.ok)
      notify?.({
        kind: "done",
        title: "Pass mission swapped",
        text: "The new mission is on your list.",
      });
    else
      notify?.({
        kind: "error",
        text: outcome?.message ?? "That pass mission could not be swapped.",
      });
  }

  function skipHint(cadence) {
    if (cadence && !canSkipCadence(progress.tasks, cadence, now))
      return "No other tasks are left for this reset.";
    if (skips.tokens < 1)
      return skips.waitMs > 0
        ? `No Task Skip left. The next one can be bought in ${waitText(skips.waitMs)}.`
        : "No Task Skip left. Buy one in Shop → More or find one in chests.";
    const cadenceWait = cadence ? (skips.useWaitMs?.[cadence] ?? 0) : 0;
    if (cadenceWait > 0)
      return `Swap cooldown active for ${cadence} tasks (${waitText(cadenceWait)} left).`;
    return "Swap this task for another from its pool (15m cooldown per list).";
  }

  return (
    <>
      {!cloudUser && !progress.profile && guestHasTaskProgress && (
        <div className="guest-save-notice">
          <p>Guest task progress is temporary. Name a profile to keep it.</p>
          <button className="secondary-button" onClick={openSignup}>
            Name profile
          </button>
        </div>
      )}
      <div className="tasks-view-switch" role="group" aria-label="Task list">
        <button
          type="button"
          className={activeView === "regular" ? "is-active" : ""}
          aria-pressed={activeView === "regular"}
          onClick={() => setActiveView("regular")}
        >
          <ListChecks size={18} aria-hidden="true" />
          <span className="tasks-view-copy">
            <strong>Tasks</strong>
            <small>Daily · Weekly</small>
          </span>
          {summary.ready > 0 && (
            <span
              className="tasks-view-ready"
              aria-label={`${summary.ready} ready`}
            >
              {summary.ready}
            </span>
          )}
        </button>
        <button
          type="button"
          className={activeView === "pass" ? "is-active" : ""}
          aria-pressed={activeView === "pass"}
          onClick={() => setActiveView("pass")}
        >
          <Ticket size={18} aria-hidden="true" />
          <span className="tasks-view-copy">
            <strong>Battle Pass</strong>
            <small>
              Level {passLevel} of {BATTLE_PASS_LEVELS}
            </small>
          </span>
          {passReady > 0 && (
            <span
              className="tasks-view-ready"
              aria-label={`${passReady} ready`}
            >
              {passReady}
            </span>
          )}
        </button>
      </div>
      {activeView === "regular" ? (
        <section className="tasks-summary" aria-label="Task summary">
          <div className="tasks-stat">
            <span className="tasks-stat-label">Available</span>
            <strong>
              <Coins size={15} aria-hidden="true" />
              {formatEP(progress.balance)} EP
            </strong>
          </div>
          <div className="tasks-stat">
            <span className="tasks-stat-label">Ready</span>
            <strong>
              {summary.ready} <small>to claim</small>
            </strong>
            <small className="tasks-stat-note">
              {readyEP > 0
                ? `Worth +${formatEP(readyEP)} EP together`
                : "Nothing waiting for you"}
            </small>
          </div>
          <div className="tasks-stat">
            <span className="tasks-stat-label">Claimed</span>
            <strong>
              {summary.claimed} <small>of {summary.total} this reset</small>
            </strong>
          </div>
          <div className="tasks-stat">
            <span className="tasks-stat-label">Task Skips</span>
            <strong>
              {skips.tokens} <small>of {skips.limit} held</small>
            </strong>
            <small className="tasks-stat-note">
              {skipNote}
              {!skipsFull && skips.waitMs === 0 && navigate && (
                <>
                  {" · "}
                  <button
                    type="button"
                    className="tasks-buy-skip-link"
                    onClick={() => navigate("shop", "more")}
                  >
                    Buy Skip
                  </button>
                </>
              )}
            </small>
          </div>
        </section>
      ) : (
        <section
          className="tasks-summary tasks-summary-pass"
          aria-label="Battle Pass summary"
        >
          <div className="tasks-stat">
            <span className="tasks-stat-label">Season</span>
            <strong>{passSeason.name}</strong>
            <small className="tasks-stat-note">
              {passLive
                ? `Season ${passSeason.index}`
                : passSeason.upcoming
                  ? `Opens ${passDateLabel(passSeason.start)}`
                  : "No active season"}
            </small>
          </div>
          <div className="tasks-stat">
            <span className="tasks-stat-label">Progress</span>
            <strong>
              {passLevel} <small>of {BATTLE_PASS_LEVELS}</small>
            </strong>
            <small className="tasks-stat-note">
              {count(pass?.xp ?? 0)} BPEP
            </small>
          </div>
          <div className="tasks-stat">
            <span className="tasks-stat-label">Ready</span>
            <strong>
              {passReady} <small>missions</small>
            </strong>
            <small className="tasks-stat-note">Claim for BPEP</small>
          </div>
        </section>
      )}
      {activeView === "regular" &&
        lists.map((list) => {
          const { cadence, views, bonus } = list;
          const allClaimed = bonus.state === "claimed";
          return (
            <section
              className="task-group"
              key={cadence}
              aria-labelledby={`task-group-${cadence}`}
            >
              <header className="task-group-head">
                <div>
                  <h2 id={`task-group-${cadence}`}>{CADENCE_NAME[cadence]}</h2>
                  <p className="task-group-sub">
                    {cadence === "daily"
                      ? "Three tasks a day, new ones at reset"
                      : "Four tasks a week, new ones on Monday"}
                  </p>
                </div>
                <div className="task-group-meta">
                  <span className="task-segments" aria-hidden="true">
                    {views.map((view) => (
                      <span
                        key={view.task.id}
                        className={`task-seg is-${view.state}`}
                      />
                    ))}
                  </span>
                  <span
                    className="task-reset"
                    title="Tasks refresh at the same time worldwide."
                  >
                    <Timer size={13} aria-hidden="true" />
                    Resets in {resetCountdown(list.reset)}
                  </span>
                </div>
              </header>
              <ul className={`task-list task-list-${cadence}`}>
                {views.map((view) => {
                  const { task } = view;
                  const shown = Math.min(view.count, view.goal);
                  const kind = KIND[task.metric] ?? {
                    name: "Task",
                    icon: CalendarDays,
                  };
                  const Icon = kind.icon;
                  const asking = confirming === task.id;
                  const percent = Math.round((shown / view.goal) * 100);
                  return (
                    <li
                      key={task.id}
                      className={`task-card is-${view.state}`}
                      data-task={task.id}
                      data-state={view.state}
                    >
                      <div className="task-card-top">
                        <span className="task-icon" aria-hidden="true">
                          <Icon size={18} />
                        </span>
                        <div className="task-card-title">
                          <span className="task-kind">{kind.name}</span>
                          <h3>{task.title}</h3>
                          <p>{task.detail}</p>
                        </div>
                        <span className="task-reward">
                          +{formatEP(task.reward)} EP
                        </span>
                      </div>
                      <div className="task-progress">
                        <progress
                          className="task-bar"
                          max={view.goal}
                          value={shown}
                          aria-label={task.title}
                          aria-valuetext={`${count(shown)} of ${count(view.goal)}`}
                        />
                        <span className="task-count">
                          {count(shown)} / {count(view.goal)}
                          <span className="task-percent"> · {percent}%</span>
                        </span>
                      </div>
                      <div className="task-card-foot">
                        {view.state === "claimed" && (
                          <span className="task-claimed">
                            <Check size={14} aria-hidden="true" /> Claimed
                          </span>
                        )}
                        {view.state === "claimable" && (
                          <button
                            className="primary-button task-claim"
                            disabled={busy}
                            aria-label={`Claim reward for ${task.title}`}
                            onClick={() => claim(list, task)}
                          >
                            {pending === task.id ? "Claiming…" : "Claim"}
                          </button>
                        )}
                        {view.state === "open" && !asking && (
                          <button
                            className="secondary-button task-skip"
                            disabled={
                              busy ||
                              skips.tokens < 1 ||
                              (skips.useWaitMs?.[task.cadence] ?? 0) > 0 ||
                              !canSkipCadence(progress.tasks, task.cadence, now)
                            }
                            aria-label={`Skip ${task.title}`}
                            title={skipHint(task.cadence)}
                            onClick={() => setConfirming(task.id)}
                          >
                            <ArrowRightLeft size={13} aria-hidden="true" />
                            {pending === task.id
                              ? "Swapping…"
                              : (skips.useWaitMs?.[task.cadence] ?? 0) > 0
                                ? waitText(skips.useWaitMs[task.cadence])
                                : "Skip"}
                          </button>
                        )}
                        {view.state === "open" && asking && (
                          <span className="task-confirm">
                            <span>Swap it for another? Uses a Task Skip.</span>
                            <button
                              className="primary-button"
                              disabled={busy}
                              aria-label={`Confirm skip of ${task.title}`}
                              onClick={() => skip(task)}
                            >
                              Swap
                            </button>
                            <button
                              className="secondary-button"
                              onClick={() => setConfirming("")}
                            >
                              Keep
                            </button>
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div
                className={`task-bonus is-${bonus.state}`}
                data-bonus={cadence}
                data-state={bonus.state}
              >
                <span className="task-bonus-icon" aria-hidden="true">
                  {allClaimed ? <CheckCheck size={16} /> : <Gift size={16} />}
                </span>
                <div className="task-bonus-text">
                  <strong>
                    {CADENCE_NAME[cadence]} list bonus · +
                    {formatEP(bonus.reward)} EP
                  </strong>
                  <span>
                    {allClaimed
                      ? "Paid. Every task on this list is claimed."
                      : bonus.state === "claimable"
                        ? "Ready to collect."
                        : `${bonus.done} of ${bonus.total} claimed. Claim every task to unlock it.`}
                  </span>
                </div>
                {bonus.state === "claimable" && (
                  <button
                    className="primary-button task-claim"
                    disabled={busy}
                    aria-label={`Collect ${cadence} list bonus`}
                    onClick={() => collect(list)}
                  >
                    {pending === `bonus-${cadence}` ? "Collecting…" : "Collect"}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      {activeView === "pass" && (
        <section className="task-pass" aria-labelledby="task-pass-title">
          <header className="task-pass-head">
            <h2 id="task-pass-title">Pass missions</h2>
            <span className="task-pass-status">
              {passLive
                ? `${passSeason.name} · level ${passLevel}/${BATTLE_PASS_LEVELS}`
                : passSeason.upcoming
                  ? `${passSeason.name} opens ${passDateLabel(passSeason.start)}`
                  : "No active season"}
            </span>
          </header>
          {!passLive ? (
            <p className="task-pass-closed" role="status">
              Pass missions appear when the season opens.
            </p>
          ) : (
            passSections.map((section) => {
              const { cadence, missions } = section;
              const swapped =
                cadence === "daily"
                  ? Math.max(0, PASS_DAILY_REROLLS - section.rerolls)
                  : 0;
              return (
                <section
                  className="task-group task-group-pass"
                  key={cadence}
                  aria-labelledby={`task-pass-${cadence}`}
                >
                  <header className="task-group-head">
                    <div>
                      <h3 id={`task-pass-${cadence}`}>
                        {PASS_SECTION_NAME[cadence]}
                      </h3>
                      <p className="task-group-sub">
                        {cadence === "season"
                          ? "Long goals that stay with the season."
                          : `Resets in ${resetCountdown(section.reset)} UTC.`}
                        {cadence === "daily" &&
                          ` Free swaps left today: ${swapped}.`}
                      </p>
                    </div>
                    <div className="task-group-meta">
                      <span className="task-segments" aria-hidden="true">
                        {missions.map((view) => (
                          <span
                            key={view.mission.id}
                            className={`task-seg is-${view.state}`}
                          />
                        ))}
                      </span>
                      <span className="task-reset">
                        {missions.length} of {PASS_ACTIVE[cadence]} active
                      </span>
                    </div>
                  </header>
                  <ul className={`task-list task-list-pass-${cadence}`}>
                    {missions.map((view) => {
                      const { mission } = view;
                      const shown = Math.min(view.count, view.goal);
                      const percent = Math.round((shown / view.goal) * 100);
                      return (
                        <li
                          key={mission.id}
                          className={`task-card is-${view.state}`}
                          data-pass-mission={mission.id}
                          data-state={view.state}
                        >
                          <div className="task-card-top">
                            <span className="task-icon" aria-hidden="true">
                              <Ticket size={18} />
                            </span>
                            <div className="task-card-title">
                              <span className="task-kind">Battle Pass</span>
                              <h3>{mission.title}</h3>
                              <p>{mission.detail}</p>
                            </div>
                            <span className="task-reward task-reward-pass">
                              +{count(mission.reward)} BPEP
                              {mission.boost && (
                                <span className="task-reward-boost">
                                  <Zap size={11} aria-hidden="true" />+
                                  {mission.boost.charges}{" "}
                                  {passBoostById(mission.boost.id)?.name}
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="task-progress">
                            <progress
                              className="task-bar"
                              max={view.goal}
                              value={shown}
                              aria-label={mission.title}
                              aria-valuetext={`${count(shown)} of ${count(view.goal)}`}
                            />
                            <span className="task-count">
                              {count(shown)} / {count(view.goal)}
                              <span className="task-percent">
                                {" "}
                                · {percent}%
                              </span>
                            </span>
                          </div>
                          <div className="task-card-foot">
                            {view.state === "claimed" && (
                              <span className="task-claimed">
                                <Check size={14} aria-hidden="true" /> Claimed
                              </span>
                            )}
                            {view.state === "claimable" && (
                              <button
                                className="primary-button task-claim"
                                disabled={busy || !passLive}
                                aria-label={`Claim BPEP for ${mission.title}`}
                                onClick={() => claimPass(mission)}
                              >
                                {pending === `pass-${mission.id}`
                                  ? "Claiming…"
                                  : "Claim"}
                              </button>
                            )}
                            {view.state === "open" &&
                              cadence === "daily" &&
                              passLive && (
                                <button
                                  className="secondary-button task-skip"
                                  disabled={
                                    busy ||
                                    section.rerolls >= PASS_DAILY_REROLLS
                                  }
                                  aria-label={`Swap ${mission.title}`}
                                  onClick={() => swapPass(mission)}
                                >
                                  <ArrowRightLeft
                                    size={13}
                                    aria-hidden="true"
                                  />{" "}
                                  Swap
                                </button>
                              )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
        </section>
      )}
    </>
  );
}
