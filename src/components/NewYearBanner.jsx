import React, { useEffect, useState } from "react";
import { Sparkles, Timer, Clock } from "lucide-react";
import { gameNow } from "../game-clock.js";
import {
  NEW_YEAR_END,
  NEW_YEAR_EVE,
  newYearHour,
  newYearIsToday,
  newYearVisible,
} from "../new-year.js";
import "../new-year.css";

const pad = (value) => String(value).padStart(2, "0");

// H:MM:SS until the next change. Hours are not zero-padded, so the banner reads
// "4:07:12" instead of "04:07:12".
export function countdownParts(until, now) {
  const seconds =
    Number.isFinite(until) && Number.isFinite(now)
      ? Math.max(0, Math.ceil((until - now) / 1000))
      : 0;
  return {
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    total: seconds,
  };
}

// The whole banner ticks, but it is one small leaf: the game and its boards do
// not re-render on this clock.
export default function NewYearBanner() {
  const [now, setNow] = useState(gameNow);
  useEffect(() => {
    const tick = () => setNow(gameNow());
    const timer = setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);

  if (!newYearVisible(now)) return null;

  const slot = newYearHour(now);
  const today = newYearIsToday(now);

  // Before midnight: count down to the opening slot. During the day: count down
  // to the next hourly rotation. Neither ever goes negative because
  // countdownParts clamps at zero.
  const target = today ? slot.endsAt : NEW_YEAR_EVE;
  const parts = countdownParts(target, now);
  const accent = today ? slot.entry.accent : "#fbbf24";

  return (
    <aside
      className={`new-year-banner ${today ? "is-live" : "is-soon"}`}
      style={{ "--new-year-accent": accent }}
      aria-label={
        today
          ? `New Year's Eve event: ${slot.entry.name} at times ${slot.mult}, next rotation in ${parts.minutes} minutes`
          : `New Year's Eve starts in ${parts.hours} hours`
      }
    >
      <span className="new-year-banner-flag" aria-hidden="true">
        <Sparkles size={13} />
        <b>NEW YEAR EVE</b>
      </span>

      {today ? (
        <>
          <span className="new-year-banner-live" aria-hidden="true">
            <i />
            LIVE · {newYearHourLabel(slot.hour)} UTC
          </span>
          <strong className="new-year-banner-name">{slot.entry.name}</strong>
          <span className="new-year-banner-mult">
            ×{slot.entry.mult.toFixed(2).replace(/0$/, "")} EP
          </span>
          <span className="new-year-banner-next">
            <Timer size={12} aria-hidden="true" />
            {slot.next ? (
              <>
                {slot.next.name} ×{slot.next.mult} in
              </>
            ) : (
              <>Final hour ends in</>
            )}
            <b>
              {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
            </b>
          </span>
        </>
      ) : (
        <>
          <span className="new-year-banner-live" aria-hidden="true">
            <Clock size={11} /> Starts 31 Dec · 00:00 UTC
          </span>
          <strong className="new-year-banner-name">
            An hourly event, all day
          </strong>
          <span className="new-year-banner-next">
            <Timer size={12} aria-hidden="true" /> Opens in
            <b>
              {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
            </b>
          </span>
        </>
      )}
    </aside>
  );
}

function newYearHourLabel(hour) {
  return `${pad(hour)}:00`;
}
