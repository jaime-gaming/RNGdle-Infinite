import WinterEventHeader from "./WinterEventHeader.jsx";
import WinterEventGuide from "./WinterEventGuide.jsx";
import { WINTER_GATHERINGS } from "../winter-festival.js";
import { WINTER_ROTATIONS, winterSchedule } from "../winter-rotation.js";
import WinterMotif from "./WinterMotif.jsx";
import React, { useEffect, useRef, useState } from "react";
import { gameNow } from "../game-clock.js";
import { GOLEM_SMASH_COST } from "../rngmas.js";
import WinterFestival from "./WinterFestival.jsx";
import { WinterChapters } from "./Rngmas.jsx";

import "../winter-village.css";

export default function WinterTasks({
  progress,
  status,
  onAction,
  notify,
  canRoll = false,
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
