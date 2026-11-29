// REMOVE-RNGMAS: delete this file (and src/rngmas.js, src/rngmas.css,
// src/rngmas-auras.css, src/components/RngmasDecor.jsx, src/components/WinterMotif.jsx,
// src/components/WinterCountdown.jsx, src/components/WinterFestival.jsx,
// src/components/WinterTasks.jsx, src/winter-festival.js, src/winter-rotation.js,
// src/use-rngmas.js) when the RNGmas/Christmas event ends.
import WinterEventHeader from "./WinterEventHeader.jsx";
import WinterEventGuide from "./WinterEventGuide.jsx";
import WinterCountdown from "./WinterCountdown.jsx";
import PetIcon from "./PetIcon.jsx";
import WinterFestival from "./WinterFestival.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Coins,
  Clock3,
  Gift,
  Hammer,
  Lock,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  X,
  Zap,
} from "lucide-react";
import {
  ACTIVE_WINTER_MARKET,
  winterChapterCount,
  SNOWCOIN_EXCHANGE_EP,
  SNOWCOIN_EXCHANGE_CAP,
  ADVENT_DAYS,
  ADVENT_DOORS,
  ADVENT_FINALE,
  GOLEM_SMASH_COST,
  RNGMAS_COSMETICS_BY_ID,
  RNGMAS_TEMPORARY_THEMES,
  RNGMAS_WEEKS,
  RNGMAS_DAY_MS,
  RNGMAS_START,
  adventClaimableDays,
  adventDoorAt,
  adventFinaleAt,
  adventRewardFor,
  rngmasDateLabel,
  rngmasRangeLabel,
} from "../rngmas.js";
import { passBoostById } from "../battle-pass.js";
import { formatEP } from "../roll-data.js";
import { waitText } from "../tasks.js";
import { useModalDialog } from "../use-modal-dialog.js";
import { useRngmasStatus } from "../use-rngmas.js";
import { WINTER_GATHERINGS, winterFestivalCount } from "../winter-festival.js";
import { WINTER_ROTATIONS, winterSchedule } from "../winter-rotation.js";
import NumberBox from "./NumberBox";
import WinterMotif from "./WinterMotif.jsx";
import "../rngmas.css";
import "../winter-missions.css";

function whenLine(status) {
  if (status.active)
    return `Live now · ends in ${waitText(status.endsInMs)} (UTC)`;
  return `${rngmasDateLabel(status.start, {
    year: "numeric",
  })} · starts in ${waitText(status.startsInMs)} (UTC)`;
}

export function RngmasEventNotice({ progress, onOpenShelf, navigate }) {
  const status = useRngmasStatus();
  const [open, setOpen] = useState(false);
  const dialog = useModalDialog(open);
  const record = progress?.rngmas ?? null;
  const opened = record?.claimed?.length ?? 0;
  const defeated = Object.values(record?.golems ?? {}).filter(
    (entry) => entry.defeated,
  ).length;
  const finale = record?.finale === true;
  if (!status.shown) return null;
  return (
    <>
      <button
        type="button"
        className={`rngmas-flag winter-event ${status.active ? "is-live" : "is-soon"}`}
        data-testid="rngmas-event-button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className="rngmas-flag-art" aria-hidden="true">
          <Gift size={24} />
          <i>2026</i>
        </span>
        <span className="rngmas-flag-tag">
          <Snowflake size={13} aria-hidden="true" />
          Event
        </span>
        <span className="rngmas-flag-copy">
          <strong>RNGmas 2026</strong>
          <small>
            {status.active
              ? `${opened} / ${ADVENT_DAYS} doors · ${defeated} / ${RNGMAS_WEEKS.length} chapters`
              : `Advent calendar, weekly activities and a winter theme · ${whenLine(status)}`}
          </small>
        </span>
        <span className="rngmas-flag-when" aria-hidden="true">
          <Clock3 size={13} />
          <WinterCountdown
            until={status.active ? status.end : status.start}
            label={status.active ? "Ends in" : "Opens in"}
          />
        </span>
      </button>
      <dialog
        className="rngmas-dialog winter-event"
        ref={dialog}
        aria-labelledby="rngmas-dialog-title"
        aria-describedby="rngmas-dialog-when"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        data-testid="rngmas-event-dialog"
      >
        <button
          type="button"
          className="rngmas-dialog-close icon-button"
          aria-label="Close the event explanation"
          onClick={() => setOpen(false)}
        >
          <X size={18} />
        </button>
        <WinterEventHeader status={status} titleId="rngmas-dialog-title" />
        <p className="rngmas-when" id="rngmas-dialog-when">
          {rngmasRangeLabel()} · {status.active ? "live now" : "starts soon"} ·
          all times UTC
        </p>

        <WinterEventGuide status={status} />
        <section className="rngmas-block">
          <h3>
            <CalendarDays size={14} aria-hidden="true" /> Advent calendar
          </h3>
          <p>
            A new door opens every day from December 1. Claim it before
            midnight UTC or lose it forever. No catch-up. The last door holds
            the Gingerbread aura, and on December 25 the RNGmas Star opens its
            own door.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <ShoppingBag size={14} aria-hidden="true" /> The winter trail
          </h3>
          <p>
            Each chapter has a different activity: the Christmas market, the
            Snowcoin exchange, Golem Smash, the gift workshop and the New Year
            countdown. Complete and claim each activity during its week for a
            permanent aura, Snowcoins and a different boost bundle.
          </p>
          <p className="rngmas-note">
            From December 1 to 8, prepare a strike for{" "}
            {formatEP(GOLEM_SMASH_COST)} EP, then roll normally. The number you
            roll is the damage. No critical multipliers. Prepared strikes
            survive reloads.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <Sparkles size={14} aria-hidden="true" /> The winter look
          </h3>
          <p>
            From December 1 until January 2 UTC, the Appearance menu offers{" "}
            {RNGMAS_TEMPORARY_THEMES.map((entry) => entry.label).join(" and ")},
            with snow drifting past the page edges. It leaves the menu when the
            season ends and falls back to the regular dark theme.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <Star size={14} aria-hidden="true" /> Weekly activities
          </h3>
          <ul className="rngmas-week-list">
            {RNGMAS_WEEKS.map((week) => {
              const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
              return (
                <li key={week.id}>
                  <span
                    className="aura-swatch"
                    aria-hidden="true"
                    style={{
                      "--swatch-a": aura.swatch[0],
                      "--swatch-b": aura.swatch[1],
                    }}
                  />
                  <span>
                    <strong>{week.name}</strong>
                    <small>
                      {rngmasDateLabel(week.start)} –{" "}
                      {rngmasDateLabel(week.end)}
                    </small>
                  </span>
                  <em>{aura.name}</em>
                </li>
              );
            })}
          </ul>
        </section>

        <p className="rngmas-fine">
          The event combines missions, mini-events, a calendar and cosmetics. It
          never touches the draw, the scoring tables, badge values or
          cooldowns. Every aura you earn is permanent, so a rebirth, a
          prestige, a Rollback or a fresh start can never take it away.
        </p>
        <div className="rngmas-dialog-actions">
          {onOpenShelf && (
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setOpen(false);
                onOpenShelf("rngmas");
              }}
            >
              <CalendarDays size={15} /> Open RNGmas
            </button>
          )}
          {navigate && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setOpen(false);
                navigate("shop");
              }}
            >
              Back to the shop
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

function doorRewardLabel(door) {
  const reward = adventRewardFor(door.day);
  if (!reward) return "??";
  if (reward.ep) return formatEP(reward.ep);
  return reward.item?.name ?? "Aura";
}

const CONFETTI_COLORS = [
  "#15803d",
  "#991b1b",
  "#d97706",
  "#fbbf24",
  "#7dd3fc",
  "#c084fc",
];

function villageEventState(festival, event, now) {
  const count = winterFestivalCount(festival, event);
  const claimed = event.start
    ? Boolean(festival.live?.[event.id]?.claimed)
    : Boolean(festival.claimed?.includes(event.id));
  const open = now >= event.start && now < event.end;
  return { count, claimed, open };
}

function ClaimConfetti({ active, onEnd }) {
  if (!active) return null;
  const [pieces, setPieces] = useState(
    Array.from({ length: 44 }, (_, index) => index),
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      setPieces([]);
      onEnd?.();
    }, 1700);
    return () => clearTimeout(timer);
  }, [onEnd]);
  const prefersReduced =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || pieces.length === 0) return null;
  return (
    <div className="rngmas-confetti" aria-hidden="true">
      {pieces.map((index) => {
        const side = index % 2 === 0 ? -1 : 1;
        return (
          <span
            key={index}
            className="rngmas-confetti-piece"
            style={{
              left: `${50 + side * (14 + (index % 6) * 10)}vw`,
              background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
              "--dx": `${side * (22 + (index % 9) * 14)}vw`,
              "--dy": `${-30 - (index % 11) * 18}vh`,
              "--r": `${((index % 13) - 6) * 60}deg`,
              "--s": `${0.6 + (index % 5) * 0.15}`,
              delay: `${index * 10}ms`,
            }}
          />
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Snow ambience                                                     */
/* ------------------------------------------------------------------ */

const SNOW_COLORS = ["#ffffff", "#e2e8f0", "#cbd5e1"];

function RngmasSnow({ count = 26 }) {
  const [flakes] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 12,
      duration: 10 + Math.random() * 10,
      size: 3 + Math.random() * 6,
      color: SNOW_COLORS[Math.floor(Math.random() * SNOW_COLORS.length)],
    })),
  );
  const prefersReduced =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return null;
  return (
    <div className="rngmas-snow" aria-hidden="true">
      {flakes.map((flake) => (
        <div
          key={flake.id}
          className="rngmas-snow-flake"
          style={{
            left: `${flake.left}vw`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            background: flake.color,
            "--dx": `${(Math.random() - 0.5) * 60}vw`,
            "animation-delay": `${flake.delay}s`,
            "animation-duration": `${flake.duration}s`,
            opacity: Math.random() * 0.6 + 0.2,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Unlock toast                                                      */
/* ------------------------------------------------------------------ */

function UnlockToast({ active, title, subtitle, onEnd }) {
  if (!active) return null;
  const [showing, setShowing] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowing(false);
      setTimeout(() => onEnd?.(), 400);
    }, 3000);
    return () => clearTimeout(timer);
  }, [onEnd]);
  if (!showing) return null;
  return (
    <div className="rngmas-unlock-toast" role="status" aria-label="Unlocked">
      <span className="rngmas-unlock-toast-icon" aria-hidden="true">
        ★
      </span>
      <div className="rngmas-unlock-toast-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Village now / live activity                                       */
/* ------------------------------------------------------------------ */

export function VillageNow({ progress, status, onAction, pending, onCelebrate }) {
  const festival = progress.rngmas.festival;
  const now = status.now;
  const events = [...WINTER_GATHERINGS, ...WINTER_ROTATIONS];
  const schedule = winterSchedule(events, now);
  const current = schedule.active[0];
  const upcoming = schedule.upcoming[0];
  if (!current && !upcoming) return null;

  const currentState = current ? villageEventState(festival, current, now) : null;
  const ready = Boolean(
    currentState &&
      currentState.open &&
      currentState.count >= current.goal &&
      !currentState.claimed,
  );
  const claimableNow = ready && !pending;

  const upcomingLabel = upcoming
    ? `Next: ${upcoming.name} · ${rngmasDateLabel(upcoming.start)} UTC`
    : "";

  return (
    <section className="village-now winter-event" aria-label="Village now">
      <div className="rngmas-section-heading">
        <div>
          <Snowflake size={15} aria-hidden="true" />
          <h3>Village now</h3>
          <p>
            One village activity is open each day. The current activity counts
            toward your next primary online roll; extra skill rolls and
            offline rolls do not count.
          </p>
        </div>
        <span className="rngmas-section-stat" aria-hidden="true">
          {current
            ? `Until ${rngmasDateLabel(current.end)} UTC`
            : "No activity open"}
        </span>
      </div>

      {current && (
        <article className="village-card">
          <div className="village-motif">
            <WinterMotif motif={current.motif ?? "parcel"} size={48} aria-hidden="true" />
          </div>
          <div className="village-body">
            <div className="village-top">
              <strong>{current.name}</strong>
              <span className="village-state">
                {currentState.claimed ? "Claimed" : ready ? "Ready to claim" : currentState.open ? "Open" : "Closed"}
              </span>
            </div>
            <p className="village-blurb">{current.description}</p>
            <label className="village-progress-label">
              {currentState.count} / {current.goal}
            </label>
            <progress
              className="village-progress"
              max={current.goal}
              value={currentState.count}
              aria-label={`${current.name} progress`}
            />
            <div className="village-actions">
              <WinterCountdown
                until={current.end}
                label="Closes in"
                className="village-countdown"
              />
              {claimableNow && (
                <button
                  type="button"
                  className="primary-button village-claim"
                  onClick={() => {
                    onAction(
                      {
                        type: "winter-special-claim",
                        id: current.id,
                      },
                      `${current.name} claimed.`,
                    );
                    onCelebrate?.();
                  }}
                >
                  Claim {current.name.split(" ")[0]}
                </button>
              )}
              {!claimableNow && currentState.open && (
                <button className="secondary-button" disabled>
                  Complete the activity to claim
                </button>
              )}
            </div>
          </div>
        </article>
      )}

      {upcoming && upcomingLabel && (
        <p className="village-upcoming">
          <Clock3 size={13} aria-hidden="true" />
          <span>{upcomingLabel}</span>
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Advent trail: 25 doors, one unlocks per day                       */
/* ------------------------------------------------------------------ */

function doorUnlocked(day, now) {
  const open = RNGMAS_START + (day - 1) * RNGMAS_DAY_MS;
  return now >= open;
}

export function AdventTrail({ record, status, onClaim, pending }) {
  const now = status.now;
  const claimed = new Set(record?.claimed ?? []);
  const claimable = useMemo(
    () => new Set(adventClaimableDays(record, now)),
    [record, now],
  );
  const finale = adventFinaleAt(now);
  const opened = claimed.size;
  const finaleClaimed = record?.finale === true;
  const unlockedDays = Math.min(
    ADVENT_DAYS,
    Math.max(0, Math.floor((now - RNGMAS_START) / RNGMAS_DAY_MS) + 1),
  );

  const [toast, setToast] = useState(null);

  return (
    <section className="rngmas-advent-trail" aria-label="Advent calendar">
      <div className="rngmas-section-heading">
        <div>
          <h3>
            <CalendarDays size={16} aria-hidden="true" />
            Advent calendar
          </h3>
          <p>
            One door unlocks each day from December 1. Claim it before
            midnight UTC or lose it forever.
          </p>
        </div>
        <span className="rngmas-section-stat">
          {opened} / {ADVENT_DAYS} opened
          {finaleClaimed ? " · star claimed" : ""}
        </span>
      </div>

      {!status.over && (
        <div className="rngmas-trail-summary">
          <span className="rngmas-trail-stat">
            <strong>{unlockedDays}</strong>
            <small>doors unlocked</small>
          </span>
          <span className="rngmas-trail-stat">
            <strong>{opened}</strong>
            <small>doors opened</small>
          </span>
          <span className="rngmas-trail-stat">
            <strong>{Math.max(0, unlockedDays - opened)}</strong>
            <small>waiting to open</small>
          </span>
        </div>
      )}

      {!status.over && (
        <WinterCountdown
          until={
            status.upcoming
              ? status.start
              : Math.floor(now / RNGMAS_DAY_MS) * RNGMAS_DAY_MS +
                RNGMAS_DAY_MS
          }
          label={status.upcoming ? "First door opens in" : "UTC daily reset in"}
          className="advent-trail-countdown"
        />
      )}

      <div className="advent-trail-grid">
        {ADVENT_DOORS.map((door) => {
          const isUnlocked = doorUnlocked(door.day, now);
          const isClaimed = claimed.has(door.day);
          const canClaim = claimable.has(door.day);
          const state = adventDoorAt(door.day, now);
          const reward = adventRewardFor(door.day);
          const isMissed = state.missed && !isClaimed;
          return (
            <button
              type="button"
              key={door.day}
              className={`advent-door-card ${
                isClaimed ? "is-claimed" : ""
              } ${canClaim ? "is-open" : ""} ${isMissed ? "is-missed" : ""} ${
                !isUnlocked ? "" : "is-unlocked"
              }`}
              disabled={!isUnlocked || !canClaim || pending}
              onClick={() => {
                if (canClaim && !isClaimed) {
                  const result = onClaim(door.day);
                  if (result && typeof result.then === "function") {
                    void result.then((success) => {
                      if (success) {
                        setToast({
                          title: `Door ${door.day} opened`,
                          subtitle: doorRewardLabel(door),
                        });
                      }
                    });
                  }
                }
              }}
              aria-label={
                "Advent door " +
                door.day +
                (isClaimed
                  ? ", opened"
                  : canClaim
                    ? ", open now"
                    : isMissed
                      ? ", missed"
                      : ", locked until " + rngmasDateLabel(state.open))
              }
            >
              <div className="advent-door-seal">
                <span className="advent-door-number">{door.day}</span>
                {isClaimed ? (
                  <Check size={14} />
                ) : canClaim ? (
                  <Gift size={14} />
                ) : (
                  <Lock size={12} />
                )}
                <div className="advent-door-open-flap" aria-hidden="true" />
                <div className="advent-door-glow" aria-hidden="true" />
              </div>
              <span className="advent-door-reward">
                {isClaimed || canClaim
                  ? doorRewardLabel(door)
                  : isUnlocked
                    ? "?"
                    : "???"}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className={`advent-star ${finaleClaimed ? "is-claimed" : ""} ${
          finale.openNow && !finaleClaimed ? "is-open" : ""
        }`}
        disabled={!finale.openNow || finaleClaimed || pending}
        onClick={() => {
          const result = onClaim(ADVENT_FINALE.day);
          if (result && typeof result.then === "function") {
            void result.then((success) => {
              if (success) {
                setToast({
                  title: "RNGmas Star",
                  subtitle: "Limited aura claimed.",
                });
              }
            });
          }
        }}
        aria-label={
          "Christmas Day star" +
          (finaleClaimed
            ? ", claimed"
            : finale.openNow
              ? ", open now"
              : finale.missed
                ? ", missed"
                : ", opens December 25")
        }
        data-testid="advent-star"
      >
        <span className="advent-star-art" aria-hidden="true">
          <Star size={26} />
        </span>
        <span className="advent-star-copy">
          <strong>Christmas Day · RNGmas Star</strong>
          <small>
            {finaleClaimed
              ? "The star is yours. Forever."
              : finale.openNow
                ? "Open the star and claim the limited aura."
                : finale.missed
                  ? "Missed · this door closed at midnight UTC."
                  : "Opens December 25 · " +
                    waitText(Math.max(0, finale.open - now))}
          </small>
        </span>
        <span className="advent-star-aura" aria-hidden="true">
          <NumberBox
            value="25"
            tier="rare"
            aura="rngmas-star"
            compact
            className="advent-star-number"
          />
        </span>
      </button>

      {toast && (
        <UnlockToast
          active
          title={toast.title}
          subtitle={toast.subtitle}
          onEnd={() => setToast(null)}
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Village map: weekly locations unlock progressively                */
/* ------------------------------------------------------------------ */

const VILLAGE_NODES = [
  {
    id: "trail",
    label: "Advent square",
    icon: <CalendarDays size={22} aria-hidden="true" />,
    art: <Gift size={26} aria-hidden="true" />,
    unlockDay: 1,
    zone: "trail",
  },
  {
    id: "chapter-1",
    label: "Golem Smash",
    icon: <Hammer size={22} aria-hidden="true" />,
    art: <WinterMotif motif="tree" size={26} aria-hidden="true" />,
    unlockDay: 1,
    zone: "chapters",
  },
  {
    id: "chapter-2",
    label: "Christmas market",
    icon: <ShoppingBag size={22} aria-hidden="true" />,
    art: <WinterMotif motif="parcel" size={26} aria-hidden="true" />,
    unlockDay: 8,
    zone: "chapters",
  },
  {
    id: "chapter-3",
    label: "Snowcoin exchange",
    icon: <Coins size={22} aria-hidden="true" />,
    art: <WinterMotif motif="bell" size={26} aria-hidden="true" />,
    unlockDay: 15,
    zone: "chapters",
  },
  {
    id: "chapter-4",
    label: "Gift workshop",
    icon: <Gift size={22} aria-hidden="true" />,
    art: <WinterMotif motif="lantern" size={26} aria-hidden="true" />,
    unlockDay: 22,
    zone: "chapters",
  },
  {
    id: "chapter-5",
    label: "Midnight countdown",
    icon: <Clock3 size={22} aria-hidden="true" />,
    art: <WinterMotif motif="star" size={26} aria-hidden="true" />,
    unlockDay: 29,
    zone: "chapters",
  },
];

export function VillageMap({ progress, status, onNavigate }) {
  const now = status.now;
  const record = progress.rngmas;
  const unlockedDays = Math.min(
    ADVENT_DAYS,
    Math.max(0, Math.floor((now - RNGMAS_START) / RNGMAS_DAY_MS) + 1),
  );

  return (
    <section className="rngmas-village-map" aria-label="Village map">
      {VILLAGE_NODES.map((node) => {
        const isUnlocked = unlockedDays >= node.unlockDay;
        let state = "";
        let collected = false;
        if (node.id === "trail") {
          const opened = record.claimed?.length ?? 0;
          state = `${opened} / ${ADVENT_DAYS}`;
          collected = record.finale === true;
        } else {
          const week = RNGMAS_WEEKS.find(
            (w) => `chapter-${w.index}` === node.id,
          );
          if (week) {
            const defeated = record.golems?.[week.id]?.defeated ?? false;
            collected = defeated;
            const count = winterChapterCount(record, week);
            state = defeated
              ? "Claimed"
              : count >= week.goal
                ? "Ready to claim"
                : `${formatEP(count)} / ${formatEP(week.goal)}`;
          }
        }
        return (
          <button
            type="button"
            key={node.id}
            className={`village-node ${
              isUnlocked ? "is-unlocked" : ""
            } ${collected ? "is-complete" : ""}`}
            disabled={!isUnlocked}
            onClick={isUnlocked ? () => onNavigate?.(node.zone) : undefined}
            aria-label={`${node.label}: ${state}`}
          >
            <div className="village-node-art">{node.art}</div>
            <div className="village-node-unlock-ring" aria-hidden="true" />
            <span className="village-node-title">{node.label}</span>
            <span className="village-node-state" data-state={state}>
              {state}
            </span>
          </button>
        );
      })}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Golem scene                                                       */
/* ------------------------------------------------------------------ */

function WinterGolem({ record, goal }) {
  return (
    <div
      className="winter-golem-scene"
      data-armed={record.armed}
      data-finished={record.damage >= goal}
      aria-hidden="true"
    >
      <svg
        key={`${record.strikes}:${record.lastNumber}`}
        data-hit={record.lastNumber != null}
        viewBox="0 0 240 180"
        fill="none"
      >
        <ellipse
          cx="120"
          cy="166"
          rx="74"
          ry="7"
          fill="currentColor"
          opacity=".12"
        />
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path
            d="m80 65-22 9-12 50 22 6 18-33m74-32 22 9 12 50-22 6-18-33"
            fill="var(--surface)"
          />
          <path
            d="m84 58 14-22h44l14 22 7 70-22 16H99l-22-16Z"
            fill="var(--surface)"
          />
          <path
            d="m89 138-5 24h28l4-18m35-6 5 24h-28l-4-18"
            fill="var(--surface)"
          />
          <path d="m98 36-8-11 19 4 11-15 11 15 19-4-8 11M94 65h17m18 0h17" />
          <path
            d="m120 83 15 18-15 23-15-23Z"
            className="winter-golem-heart"
            fill="currentColor"
          />
          <path d="m90 83 9 12-8 16m59-28-9 12 8 16m-47-60h36" opacity=".5" />
        </g>
        <path
          d="m54 48 3-7 3 7 7 3-7 3-3 7-3-7-7-3Zm130-23 2-5 2 5 5 2-5 2-2 5-2-5-5-2Z"
          fill="currentColor"
          opacity=".6"
        />
      </svg>
      <span>
        {record.damage >= goal
          ? "Golem defeated · collect your reward"
          : record.armed
            ? "Strike prepared · your next number lands here"
            : `${formatEP(Math.max(0, goal - record.damage))} damage remaining`}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Golem Smash weekly chapter                                        */
/* ------------------------------------------------------------------ */

export function GolemSmash({ progress, status, onSmash, onClaim, pending }) {
  const week = status.week;
  if (!week) return null;
  const record = progress.rngmas.golems[week.id];
  const isGolem = week.metric === "damage";
  const count = winterChapterCount(progress.rngmas, week);
  const ready = count >= week.goal;
  const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
  return (
    <section aria-label="Weekly winter activity">
      <ul className="winter-missions">
        <li
          className="winter-mission"
          data-state={
            record.defeated ? "collected" : ready ? "claimable" : "open"
          }
          style={{ "--treat-a": aura.swatch[0], "--treat-b": aura.swatch[1] }}
        >
          <WinterCountdown until={week.end} label="Chapter closes in" />
          <div className="winter-mission-top">
            <span>
              Chapter {week.index} · {rngmasDateLabel(week.start)} –{" "}
              {rngmasDateLabel(week.end)} UTC
            </span>
            <span>
              {record.defeated
                ? "Claimed"
                : ready
                  ? "Ready to claim"
                  : "In progress"}
            </span>
          </div>
          {isGolem && <WinterGolem record={record} goal={week.goal} />}
          <div className="winter-mission-preview" aria-hidden="true">
            <NumberBox
              value={record.lastNumber ?? "2026"}
              tier="rare"
              aura={aura.id}
              compact
            />
          </div>
          <h3>{week.name}</h3>
          <p>{week.blurb}</p>
          <div className="winter-mission-meter">
            <span>
              {formatEP(count)} / {formatEP(week.goal)}{" "}
              {isGolem
                ? "damage"
                : week.metric === "purchases"
                  ? "stalls"
                  : week.metric === "exchanged"
                    ? "Snowcoins exchanged"
                    : "rolls"}
            </span>
            <progress
              max={week.goal}
              value={count}
              aria-label={`${week.name} progress`}
            />
          </div>
          {isGolem && !ready && !record.defeated && (
            <>
              <p className="rngmas-note">
                One prepared strike uses your next normal roll: 0 to 1,000,000
                damage, averaging 500,000. No multipliers or critical hits.
                About 50 strikes (5,000,000 EP) on average. Skills and offline
                rolls do not add damage.
              </p>
              {record.lastNumber != null && (
                <p role="status">
                  Last strike: <strong>{formatEP(record.lastNumber)}</strong>{" "}
                  damage · {record.strikes} strikes
                </p>
              )}
              {record.armed ? (
                <p role="status">
                  Strike prepared.{" "}
                  <a href={import.meta.env.BASE_URL}>Go to Roll</a> to land it.
                  Saved across reloads; land it before this chapter ends.
                </p>
              ) : (
                <button
                  className="secondary-button"
                  disabled={
                    pending ||
                    progress.balance < GOLEM_SMASH_COST ||
                    !!progress.pendingRoll
                  }
                  onClick={onSmash}
                >
                  Prepare strike · {formatEP(GOLEM_SMASH_COST)} EP
                </button>
              )}
            </>
          )}
          <p className="winter-mission-reward">
            <Gift size={14} aria-hidden="true" />{" "}
            <strong>
              {aura.name}
              {week.ep ? ` + ${formatEP(week.ep)} EP` : ""}
            </strong>{" "}
            · {week.coins} Snowcoins + {week.charges}{" "}
            {passBoostById(week.boost).name} charges
          </p>
          <button
            className={ready ? "primary-button" : "secondary-button"}
            disabled={pending || !ready || record.defeated}
            onClick={onClaim}
          >
            {record.defeated
              ? "In your collection"
              : ready
                ? `Claim ${aura.name}`
                : "Complete activity to claim"}
          </button>
        </li>
        <li className="winter-mission">
          <h3>This week's rules</h3>
          <p>{weekRulesTextFor(week)}</p>
          <p>
            The calendar is separate: each door must be claimed on its own UTC
            day.
          </p>
        </li>
      </ul>
    </section>
  );
}

function weekRulesTextFor(week) {
  if (week.metric === "purchases") {
    return "Buy from three distinct stalls below, then claim this chapter's aura before December 15 UTC. Each stall can be bought once.";
  }
  if (week.metric === "exchanged") {
    return "Exchange 100 Snowcoins below, then claim this chapter's aura before December 22 UTC. Coins earned from rolls do not count toward the exchange goal.";
  }
  return "Progress comes from your primary online roll only. Extra skill results and offline rolls do not count. Auto-Roll counts. Claim before this chapter ends; there is no catch-up. Collected auras survive resets.";
}

/* ------------------------------------------------------------------ */
/*  Snowcoins market and exchange                                     */
/* ------------------------------------------------------------------ */

export function WinterEconomy({
  progress,
  status,
  onAction,
  pending,
  zone = "all",
}) {
  const [amount, setAmount] = useState("10");
  if (status.over) return null;
  const record = progress.rngmas;
  const index = status.week?.index ?? 0;
  const exchanged = record.snowcoinsExchanged ?? 0;
  const count = Number(amount);
  return (
    <section
      className="advent-calendar"
      aria-label="Snowcoins and winter stalls"
    >
      {zone === "all" && (
        <div className="rngmas-section-heading">
          <div>
            <h3>
              Snowcoins · {(record.snowcoins ?? 0).toLocaleString("en-US")}
            </h3>
            <p>
              One Snowcoin per primary online roll, including Auto-Roll. No
              coins from extra skill results or offline rolls. Spend before
              January 2 UTC; coins have no EP cash-out.
            </p>
          </div>
        </div>
      )}
      <div className="winter-market-layout">
        {zone !== "exchange" && (
          <div className="winter-market">
            <h3>Christmas market</h3>
            <WinterCountdown
              until={index < 2 ? RNGMAS_WEEKS[1].start : status.end}
              label={index < 2 ? "Market opens in" : "Market closes in"}
            />
            <p>
              {index < 2
                ? "Opens December 8 UTC."
                : "Open until January 2 UTC. Each offer can be bought once. Charges stay in your inventory after the event."}
            </p>
            <div
              className="winter-stamps"
              aria-label={`${record.marketPurchases?.length ?? 0} of ${ACTIVE_WINTER_MARKET.length} stalls visited`}
            >
              {ACTIVE_WINTER_MARKET.map((item, index) => (
                <span
                  key={item.id}
                  data-earned={(record.marketPurchases ?? []).includes(item.id)}
                >
                  <Check size={15} aria-hidden="true" />
                  {index + 1}
                </span>
              ))}
              <p>
                Visit three stalls during Chapter 2 to collect Emberlight. Each
                offer is yours once.
              </p>
            </div>
            <div className="winter-stalls">
              {ACTIVE_WINTER_MARKET.map((item) => {
                const bought = (record.marketPurchases ?? []).includes(item.id);
                const boost =
                  item.aura || item.cosmetic ? null : passBoostById(item.boost);
                return (
                  <article
                    className="winter-stall"
                    key={item.id}
                    data-bought={bought}
                  >
                    <span className="winter-stall-tag">
                      {bought
                        ? "Claimed"
                        : item.cosmetic
                          ? "Companion skin"
                          : item.aura
                            ? "Exclusive aura"
                            : item.charges
                              ? "Winter bundle"
                              : "Single charge"}
                    </span>
                    {item.cosmetic ? (
                      <PetIcon pet="axolotl" skin="polar" size={72} />
                    ) : item.aura ? (
                      <NumberBox
                        value="2026"
                        tier="rare"
                        aura={item.aura}
                        compact
                      />
                    ) : (
                      <Zap size={24} aria-hidden="true" />
                    )}
                    <h4>{item.name}</h4>
                    <p>
                      {item.aura || item.cosmetic
                        ? "Exclusive to this winter market. Kept forever, including after resets."
                        : boost.blurb}
                    </p>
                    <p>
                      {item.aura || item.cosmetic
                        ? "Permanent cosmetic · no effect on odds"
                        : `${item.charges ?? 1} charges · kept after the event`}{" "}
                    </p>
                    <button
                      className="secondary-button"
                      disabled={
                        pending ||
                        index < 2 ||
                        bought ||
                        (record.snowcoins ?? 0) < item.price
                      }
                      onClick={() =>
                        onAction(
                          { type: "winter-market-buy", id: item.id },
                          `${item.name} claimed.`,
                        )
                      }
                    >
                      {item.name}
                      {item.aura || item.cosmetic
                        ? ""
                        : ` ×${item.charges ?? 1}`}{" "}
                      · {item.price} Snowcoins
                      {bought ? " · Bought" : ""}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
        {zone !== "market" && (
          <div className="winter-exchange-desk">
            <h3>EP → Snowcoins</h3>
            <p>
              {index < 3
                ? "Opens December 15 UTC."
                : "Open until January 2 UTC."}{" "}
              1 Snowcoin costs {formatEP(SNOWCOIN_EXCHANGE_EP)} EP. One-way
              conversion, no refunds. Maximum {SNOWCOIN_EXCHANGE_CAP}
              converted during the event.
            </p>
            <label>
              Snowcoins to exchange
              <input
                type="number"
                min="1"
                max={SNOWCOIN_EXCHANGE_CAP - exchanged}
                step="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                disabled={
                  pending ||
                  index < 3 ||
                  exchanged >= SNOWCOIN_EXCHANGE_CAP
                }
              />
            </label>
            <p>
              {exchanged} / {SNOWCOIN_EXCHANGE_CAP} converted · cost{" "}
              {formatEP(
                Number.isSafeInteger(count) &&
                  count > 0 &&
                  count <= SNOWCOIN_EXCHANGE_CAP
                  ? count * SNOWCOIN_EXCHANGE_EP
                  : 0,
              )}{" "}
              EP
            </p>
            <button
              className="secondary-button"
              disabled={
                pending ||
                index < 3 ||
                !Number.isSafeInteger(count) ||
                count < 1 ||
                count + exchanged > SNOWCOIN_EXCHANGE_CAP ||
                progress.balance < count * SNOWCOIN_EXCHANGE_EP
              }
              onClick={() =>
                onAction(
                  { type: "winter-exchange", amount: count },
                  "EP exchanged for Snowcoins.",
                )
              }
            >
              Exchange EP for Snowcoins
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Individual winter chapter                                         */
/* ------------------------------------------------------------------ */

function WinterChapter({
  week,
  progress,
  status,
  onAction,
  onSmash,
  pending,
  showServices = true,
}) {
  const current = status.week?.id === week.id;
  const past = status.now >= week.end;
  const unlocked = status.now >= week.start && status.active;
  const collected = progress.rngmas.golems[week.id].defeated;
  const count = winterChapterCount(progress.rngmas, week);
  const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
  const [open, setOpen] = useState(current);
  useEffect(() => setOpen(current), [current]);
  const availableService =
    unlocked && (week.metric === "purchases" || week.metric === "exchanged");
  const label = collected
    ? "Claimed"
    : current
      ? count >= week.goal
        ? "Reward ready"
        : "Live now"
      : past
        ? availableService
          ? "Stalls still open"
          : "Chapter ended"
        : "Up next";
  const weekRulesText = weekRulesTextFor(week);
  return (
    <details
      className="winter-chapter"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      data-current={current}
      data-collected={collected}
      style={{ "--chapter-accent": week.accent }}
    >
      <summary>
        <span className="winter-chapter-number" aria-hidden="true">
          {collected ? (
            <Check size={20} />
          ) : (
            String(week.index).padStart(2, "0")
          )}
        </span>
        <span className="winter-chapter-heading">
          <small>
            CHAPTER {week.index} · {rngmasDateLabel(week.start)} –{" "}
            {rngmasDateLabel(week.end)} UTC
          </small>
          <strong>{week.name}</strong>
          <span>{label}</span>
        </span>
        <span className="winter-chapter-prize">
          {aura.name}
          <small>+ {week.coins} Snowcoins</small>
        </span>
        <ChevronDown
          className="winter-chapter-chevron"
          size={20}
          aria-hidden="true"
        />
      </summary>
      <div className="winter-chapter-content">
        {current ? (
          <GolemSmash
            progress={progress}
            status={status}
            onSmash={onSmash}
            pending={pending}
            onClaim={() =>
              onAction(
                { type: "claim-winter-week" },
                `${aura.name}, ${week.coins} Snowcoins and boost charges claimed.`,
              )
            }
          />
        ) : (
          <div className="winter-chapter-preview">
            <NumberBox value="2026" tier="rare" aura={aura.id} compact />
            <div>
              <h3>{week.name}</h3>
              {!past && (
                <WinterCountdown until={week.start} label="Chapter opens in" />
              )}
              <p>{week.blurb}</p>
              <p>
                <strong>{aura.name}</strong> · {week.coins} Snowcoins ·{" "}
                {week.charges} {passBoostById(week.boost).name} charges
                {week.ep ? ` · ${formatEP(week.ep)} EP` : ""}
              </p>
              <p>
                {collected
                  ? "Your aura is kept forever. This chapter cannot be claimed twice."
                  : past
                    ? "This chapter's aura claim has ended. Existing rewards and progress are kept."
                    : `Opens ${rngmasDateLabel(week.start)} UTC. Explore the rewards now; play when the chapter opens.`}
              </p>
            </div>
          </div>
        )}
        {showServices && availableService && (
          <WinterEconomy
            zone={week.metric === "purchases" ? "market" : "exchange"}
            progress={progress}
            status={status}
            onAction={onAction}
            pending={pending}
          />
        )}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/*  All winter chapters                                               */
/* ------------------------------------------------------------------ */

export function WinterChapters({
  showServices = true,
  progress,
  status,
  onAction,
  onSmash,
  pending,
}) {
  return (
    <section
      id="winter-chapters"
      className="winter-trail"
      aria-labelledby="winter-trail-title"
    >
      <div className="rngmas-section-heading">
        <div>
          <p className="eyebrow">THE WINTER TRAIL</p>
          <h3 id="winter-trail-title">One stop each week.</h3>
          <p>
            Open a zone to see its activity and rewards. Weekly aura claims
            expire; unlocked stalls stay open until January 2 UTC.
          </p>
        </div>
      </div>
      <div className="winter-passport" aria-label="Chapter collection">
        <Gift size={20} aria-hidden="true" />
        <div>
          <strong>
            {RNGMAS_WEEKS.filter(
              (week) => progress.rngmas.golems[week.id].defeated,
            ).length}{" "}
            / 5 chapter auras collected
          </strong>
          <p>
            Earn Snowcoins from primary online rolls and chapter rewards. Spend
            them at the market; no real money.
          </p>
        </div>
      </div>
      {RNGMAS_WEEKS.map((week) => (
        <WinterChapter
          key={week.id}
          showServices={showServices}
          week={week}
          progress={progress}
          status={status}
          onAction={onAction}
          onSmash={() => onSmash?.(week.id)}
          pending={pending}
        />
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Main shelf                                                        */
/* ------------------------------------------------------------------ */

export default function RngmasShelf({ progress, onAction, notify }) {
  const status = useRngmasStatus();
  const [pending, setPending] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const busy = useRef(false);

  async function run(action, message) {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    try {
      const result = await onAction(action);
      if (result.ok) notify?.({ kind: "done", text: message });
      else notify?.({ kind: "error", text: result.message });
      return result.ok;
    } catch (error) {
      notify?.({
        kind: "error",
        text:
          error?.message ||
          "The action could not be completed. Your saved progress has not changed.",
      });
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const claim = (day) =>
    run(
      { type: "claim-advent", day },
      day === ADVENT_FINALE.day
        ? "The RNGmas Star is yours."
        : `Advent door ${day} opened.`,
    );

  const prepareStrike = (weekId) =>
    run({ type: "golem-smash", golemId: weekId }, "Strike prepared for Golem Smash.");

  const now = status.now;
  const unlockedDays = Math.min(
    ADVENT_DAYS,
    Math.max(0, Math.floor((now - RNGMAS_START) / RNGMAS_DAY_MS) + 1),
  );
  const opened = progress.rngmas.claimed?.length ?? 0;
  const defeated = Object.values(progress.rngmas.golems ?? {}).filter(
    (entry) => entry.defeated,
  ).length;
  const currentWeek = status.week;

  function jumpTo(sectionId) {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section
      className="shop-category rngmas-shelf winter-event"
      id="shop-rngmas"
      tabIndex={-1}
    >
      <WinterEventHeader status={status} />
      <WinterEventGuide status={status} />

      <RngmasSnow />

      <nav className="winter-wayfinding" aria-label="RNGmas sections">
        <button
          type="button"
          className="secondary-button"
          onClick={() => jumpTo("rngmas-section-village")}
        >
          <Snowflake size={16} />
          Village now
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => jumpTo("rngmas-section-advent")}
        >
          <CalendarDays size={16} />
          Advent calendar
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => jumpTo("rngmas-section-chapters")}
        >
          <Clock3 size={16} />
          Weekly chapters
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => jumpTo("rngmas-section-rewards")}
        >
          <ShoppingBag size={16} />
          Rewards
        </button>
        <span>
          <Coins size={16} /> {formatEP(progress.rngmas.snowcoins ?? 0)} Snowcoins
        </span>
      </nav>

      {/* ------------------------------------------------------------------ */}
      {/*  Section 1: Village now — the current live activity (start here)    */}
      {/* ------------------------------------------------------------------ */}
      <section id="rngmas-section-village" className="rngmas-hub-section">
        <div className="rngmas-section-heading">
          <div>
            <h2>
              <Snowflake size={18} aria-hidden="true" />
              Village now
            </h2>
            <p>
              One village activity is open each day. This is where you play
              right now.
            </p>
          </div>
        </div>
        <VillageNow
          progress={progress}
          status={status}
          onAction={run}
          pending={pending}
          onCelebrate={() => setCelebrate(true)}
        />
        <p className="rngmas-hub-note">
          Want to see every location?{" "}
          <button
            type="button"
            className="text-link"
            onClick={() => jumpTo("rngmas-section-village-map")}
          >
            Open the village map →
          </button>
        </p>
      </section>

      <ClaimConfetti active={celebrate} onEnd={() => setCelebrate(false)} />

      {/* ------------------------------------------------------------------ */}
      {/*  Section 2: Today's advent door                                      */}
      {/* ------------------------------------------------------------------ */}
      <section id="rngmas-section-advent" className="rngmas-hub-section">
        <div className="rngmas-section-heading">
          <div>
            <h2>
              <CalendarDays size={18} aria-hidden="true" />
              Advent calendar
            </h2>
            <p>
              One door unlocks each day from December 1. Claim it before
              midnight UTC or lose it forever.
            </p>
          </div>
          <span className="rngmas-section-stat">
            {opened} / {ADVENT_DAYS} opened
          </span>
        </div>

        {!status.over && (
          <div className="rngmas-hub-door-grid">
            {ADVENT_DOORS.filter((door) => {
              const state = adventDoorAt(door.day, now);
              return door.day === 1 || door.day === opened + 1 || door.day === ADVENT_FINALE.day || state.missed;
            }).map((door) => {
              const isUnlocked = doorUnlocked(door.day, now);
              const isClaimed = new Set(progress.rngmas.claimed ?? []).has(door.day);
              const claimable = new Set(adventClaimableDays(progress.rngmas, now)).has(door.day);
              const state = adventDoorAt(door.day, now);
              const isMissed = state.missed && !isClaimed;
              return (
                <button
                  type="button"
                  key={door.day}
                  className={`advent-door-card hub-door ${
                    isClaimed ? "is-claimed" : ""
                  } ${claimable ? "is-open" : ""} ${isMissed ? "is-missed" : ""} ${
                    !isUnlocked ? "" : "is-unlocked"
                  }`}
                  disabled={!isUnlocked || !claimable || pending}
                  onClick={() => {
                    if (claimable && !isClaimed) {
                      void claim(door.day);
                    }
                  }}
                  aria-label={
                    "Advent door " +
                    door.day +
                    (isClaimed
                      ? ", opened"
                      : claimable
                        ? ", open now"
                        : isMissed
                          ? ", missed"
                          : ", locked until " + rngmasDateLabel(state.open))
                  }
                >
                  <div className="advent-door-seal">
                    <span className="advent-door-number">{door.day}</span>
                    {isClaimed ? (
                      <Check size={14} />
                    ) : claimable ? (
                      <Gift size={14} />
                    ) : (
                      <Lock size={12} />
                    )}
                    <div className="advent-door-open-flap" aria-hidden="true" />
                    <div className="advent-door-glow" aria-hidden="true" />
                  </div>
                  <span className="advent-door-reward">
                    {isClaimed || claimable
                      ? doorRewardLabel(door)
                      : isUnlocked
                        ? "?"
                        : "???"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {!status.over && (
          <WinterCountdown
            until={
              status.upcoming
                ? status.start
                : Math.floor(now / RNGMAS_DAY_MS) * RNGMAS_DAY_MS +
                  RNGMAS_DAY_MS
            }
            label={status.upcoming ? "First door opens in" : "UTC daily reset in"}
            className="advent-trail-countdown"
          />
        )}

        <p className="rngmas-hub-note">
          See all 24 doors and the Christmas Day star:{" "}
          <button
            type="button"
            className="text-link"
            onClick={() => jumpTo("rngmas-section-advent-trail")}
          >
            Full advent calendar →
          </button>
        </p>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/*  Section 3: This week's chapter                                      */}
      {/* ------------------------------------------------------------------ */}
      <section id="rngmas-section-chapters" className="rngmas-hub-section">
        <div className="rngmas-section-heading">
          <div>
            <h2>
              <Clock3 size={18} aria-hidden="true" />
              Weekly chapters
            </h2>
            <p>
              One stop each week. Complete the activity and claim the aura
              before the chapter ends.
            </p>
          </div>
          <span className="rngmas-section-stat">
            {defeated} / {RNGMAS_WEEKS.length} chapters claimed
          </span>
        </div>

        {currentWeek && (
          <div className="rngmas-hub-chapter-card">
            <WinterChapter
              week={currentWeek}
              progress={progress}
              status={status}
              onAction={run}
              onSmash={() => prepareStrike(currentWeek.id)}
              pending={pending}
              showServices={false}
            />
          </div>
        )}

        <p className="rngmas-hub-note">
          All five chapters.{" "}
          <button
            type="button"
            className="text-link"
            onClick={() => jumpTo("rngmas-section-all-chapters")}
          >
            View every chapter →
          </button>
        </p>
        <div id="rngmas-section-all-chapters">
          <WinterChapters
            progress={progress}
            status={status}
            onAction={run}
            onSmash={prepareStrike}
            pending={pending}
          />
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/*  Section 4: Progress summary                                         */}
      {/* ------------------------------------------------------------------ */}
      <section id="rngmas-section-rewards" className="rngmas-hub-section">
        <div className="rngmas-section-heading">
          <div>
            <h2>
              <ShoppingBag size={18} aria-hidden="true" />
              Rewards
            </h2>
            <p>
              Permanent auras, Snowcoins and boost bundles earned through the
              event. Everything you unlock is yours forever.
            </p>
          </div>
        </div>
        <WinterFestival
          collectionOnly
          progress={progress}
          status={status}
          onAction={run}
          pending={pending}
        />
      </section>

      {/* ------------------------------------------------------------------ */}
      {/*  Detailed views (jump targets)                                       */}
      {/* ------------------------------------------------------------------ */}
      <section id="rngmas-section-village-map" className="rngmas-hub-section">
        <div className="rngmas-section-heading">
          <div>
            <h2>Village map</h2>
            <p>
              Every location unlocks as the days go by. Revisit to claim what
              you missed.
            </p>
          </div>
        </div>
        <VillageMap
          progress={progress}
          status={status}
          onNavigate={(zoneId) => jumpTo(`rngmas-section-${zoneId}`)}
        />
      </section>

      <section id="rngmas-section-advent-trail" className="rngmas-hub-section">
        <AdventTrail
          record={progress.rngmas}
          status={status}
          onClaim={claim}
          pending={pending}
        />
      </section>

      <p className="rngmas-shelf-fine">
        <a href={`${import.meta.env.BASE_URL}tasks?event=rngmas`}>
          Open RNGmas missions in Tasks →
        </a>
      </p>
      <p className="rngmas-shelf-fine">
        The calendar and weekly activities award EP and permanent auras. Nothing
        here changes roll odds, scoring tables, badge values or cooldowns.
      </p>
    </section>
  );
}
