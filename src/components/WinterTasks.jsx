import WinterEventHeader from "./WinterEventHeader.jsx";
import WinterEventGuide from "./WinterEventGuide.jsx";
import { WINTER_GATHERINGS } from "../winter-festival.js";
import { WINTER_ROTATIONS, winterSchedule } from "../winter-rotation.js";
import WinterMotif from "./WinterMotif.jsx";
import WinterCountdown from "./WinterCountdown.jsx";
import React, { useEffect, useRef, useState } from "react";
import { gameNow } from "../game-clock.js";
import {
  winterDailyProgress,
  winterDailyReady,
  winterDailyResetAt,
  winterDailyTasks,
} from "../winter-daily.js";
import { GOLEM_SMASH_COST } from "../rngmas.js";
import WinterFestival from "./WinterFestival.jsx";
import { WinterChapters } from "./Rngmas.jsx";

import "../winter-village.css";

const DAILY_METRIC_ICONS = {
  rolls: "🎲",
  even: "🕯️",
  high: "⛰️",
  seven: "🍀",
  zero: "❄️",
  pairs: "🎀",
  thirds: "🔔",
  digits: "✉️",
};

function DailyTasks({ progress, status, onAction, pending }) {
  const now = status?.now ?? gameNow();
  const tasks = winterDailyTasks(now);
  const daily = progress.rngmas?.festival?.daily;
  if (!tasks.length || !status?.active) return null;
  const claimed = new Set(daily?.claimed ?? []);
  const ready = winterDailyReady(daily, now);
  const reset = winterDailyResetAt(now);
  return (
    <section
      className="winter-daily-tasks winter-event"
      aria-label="RNGmas daily tasks"
      data-testid="winter-daily-tasks"
    >
      <header className="winter-daily-heading">
        <div>
          <p className="eyebrow">DAILY WARM-UP</p>
          <h3>
            Today&apos;s three small wishes
            {ready > 0 && (
              <span className="winter-daily-ready" role="status">
                {" "}
                · {ready} ready
              </span>
            )}
          </h3>
          <p>
            Each day of the festival picks three short goals. They reset at
            midnight UTC and pay EP and Snowcoins.
          </p>
        </div>
        <WinterCountdown until={reset} label="Resets in" />
      </header>
      <ul>
        {tasks.map((task) => {
          const done = claimed.has(task.id);
          const progressValue = Math.min(
            task.goal,
            winterDailyProgress(daily, task),
          );
          const canCollect = !done && progressValue >= task.goal;
          return (
            <li key={task.id} data-done={done} data-ready={canCollect}>
              <span className="winter-daily-icon" aria-hidden="true">
                {DAILY_METRIC_ICONS[task.metric] ?? "❄️"}
              </span>
              <div className="winter-daily-copy">
                <strong>{task.title}</strong>
                <small>{task.detail}</small>
                <progress
                  max={task.goal}
                  value={progressValue}
                  aria-label={`${task.title} progress`}
                />
                <span className="winter-daily-count">
                  {progressValue} / {task.goal}
                </span>
              </div>
              <div className="winter-daily-reward" aria-label="Reward">
                <span>{task.ep.toLocaleString("en-US")} EP</span>
                <span>
                  {task.coins} Snowcoin{task.coins === 1 ? "" : "s"}
                </span>
              </div>
              <button
                type="button"
                className={canCollect ? "primary-button" : "secondary-button"}
                disabled={pending || done || !canCollect}
                onClick={() =>
                  onAction(
                    { type: "claim-winter-daily", id: task.id },
                    `${task.title}: ${task.ep.toLocaleString("en-US")} EP and ${task.coins} Snowcoins collected.`,
                  )
                }
              >
                {done ? "Collected" : canCollect ? "Collect" : "Not yet"}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="winter-daily-note">
        Only main online rolls count toward daily tasks. Auto-Roll counts; guest
        rolls and practice rolls do not.
      </p>
    </section>
  );
}

export default function WinterTasks({
  progress,
  status,
  onAction,
  notify,
  canRoll = false,
  navigate,
}) {
  const chapterFromUrl = () =>
    new URLSearchParams(globalThis.location?.search).get("week") || "";
  const [selectedWeek, setSelectedWeek] = useState(chapterFromUrl);
  const [view, setView] = useState("weekly");
  useEffect(() => {
    const sync = () => {
      const week = chapterFromUrl();
      setSelectedWeek(week);
      if (week) setView("weekly");
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function selectWeek(week) {
    const url = new URL(window.location.href);
    url.searchParams.set("event", "rngmas");
    if (week) url.searchParams.set("week", week);
    else url.searchParams.delete("week");
    window.history.pushState(window.history.state, "", url);
    setSelectedWeek(week || "");
    setView("weekly");
  }
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function run(action, message) {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    try {
      const result = await onAction(action);
      if (!result.ok || message)
        notify?.({
          kind: result.ok ? "done" : "error",
          text: result.ok ? message : result.message,
        });
      return result.ok;
    } catch (error) {
      notify?.({
        kind: "error",
        text:
          error?.message ||
          "The action could not be completed. Your saved progress is unchanged.",
      });
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  const [clock, setClock] = useState(gameNow);
  useEffect(() => {
    const timer = setInterval(() => setClock(gameNow()), 1000);
    return () => clearInterval(timer);
  }, []);
  const rollAvailable = canRoll && clock >= (progress.cooldownUntil ?? 0);
  async function rollStrike() {
    if (busy.current || !rollAvailable || progress.pendingRoll) return;
    busy.current = true;
    setPending(true);
    try {
      if (!progress.rngmas.golems.hollow.armed) {
        if (progress.balance < GOLEM_SMASH_COST) return;
        const prepared = await onAction({
          type: "golem-smash",
          golemId: "hollow",
          quantity: 1,
        });
        if (!prepared.ok) {
          notify?.({ kind: "error", text: prepared.message });
          return;
        }
      }
      const result = await onAction({ type: "draw" });
      if (!result.ok)
        notify?.({
          kind: "error",
          text: `${result.message} Your paid strike remains prepared.`,
        });
    } catch (error) {
      notify?.({
        kind: "error",
        text: `${error?.message || "The roll could not be started."} If paid, your strike remains prepared.`,
      });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <section className="winter-tasks winter-event" aria-label="RNGmas tasks">
      <WinterEventHeader status={status} />
      <WinterEventGuide status={status} />
      <DailyTasks
        progress={progress}
        status={status}
        onAction={run}
        pending={pending}
      />
      <nav className="festival-tabs" aria-label="RNGmas task sections">
        <button
          className="secondary-button"
          aria-pressed={view === "festival"}
          onClick={() => {
            if (selectedWeek) {
              const url = new URL(window.location.href);
              url.searchParams.delete("week");
              window.history.pushState(window.history.state, "", url);
              setSelectedWeek("");
            }
            setView("festival");
          }}
        >
          Missions & live events
        </button>
        <button
          className="secondary-button"
          aria-pressed={view === "weekly"}
          onClick={() => setView("weekly")}
        >
          Weekly chapters
        </button>
      </nav>
      {view === "festival" ? (
        <WinterFestival
          progress={progress}
          status={status}
          onAction={run}
          pending={pending}
          onNavigate={navigate}
        />
      ) : (
        <WinterChapters
          showServices={false}
          selectedWeek={selectedWeek}
          onSelectWeek={selectWeek}
          onFestival={() => {
            const url = new URL(window.location.href);
            url.searchParams.delete("week");
            window.history.pushState(window.history.state, "", url);
            setSelectedWeek("");
            setView("festival");
          }}
          progress={progress}
          status={status}
          onAction={run}
          onGolemRoll={rollStrike}
          rollAvailable={rollAvailable}
          rollWait={Math.max(
            0,
            Math.ceil(((progress.cooldownUntil ?? 0) - clock) / 1000),
          )}
          rollElapsed={
            progress.pendingRoll
              ? Math.max(
                  0,
                  Math.min(
                    progress.pendingRoll.rollMS,
                    clock - progress.pendingRoll.startedAt,
                  ),
                )
              : 0
          }
          onSmash={(quantity = 1) =>
            run(
              { type: "golem-smash", golemId: status.week?.id, quantity },
              `${quantity} strike${quantity === 1 ? "" : "s"} prepared. Each main online roll supplies one strike.`,
            )
          }
          pending={pending}
        />
      )}
    </section>
  );
}
