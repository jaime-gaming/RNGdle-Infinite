import React, { lazy, Suspense, useMemo, useRef, useState } from "react";
import WinterEventHeader from "./WinterEventHeader.jsx";
import WinterEventGuide from "./WinterEventGuide.jsx";
import WinterFestival from "./WinterFestival.jsx";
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
  winterMarketUnlockWeek,
  adventClaimableDays,
  adventDoorAt,
  adventFinaleAt,
  adventRewardFor,
  ornamentMilestoneFor,
  ornamentProgress,
  ORNAMENT_MILESTONES,
  rngmasDateLabel,
  rngmasRangeLabel,
} from "../rngmas.js";
import { winterDailyProgress, winterDailyTasks } from "../winter-daily.js";
import { passBoostById } from "../battle-pass.js";
import { formatEP } from "../roll-data.js";
import { pathForPage, pathForSubpage } from "../router.js";
import { waitText } from "../tasks.js";
import { useModalDialog } from "../use-modal-dialog.js";
import { useRngmasStatus } from "../use-rngmas.js";
import { WINTER_GATHERINGS, winterFestivalCount } from "../winter-festival.js";
import { WINTER_ROTATIONS, winterSchedule } from "../winter-rotation.js";
import NumberBox from "./NumberBox";
import PetIcon from "./PetIcon.jsx";
import WinterCountdown from "./WinterCountdown.jsx";
import WinterMotif from "./WinterMotif.jsx";
// The Gift cabin carries the 3D scene bundle, so it loads only when opened.
const GiftCabin = lazy(() => import("./GiftCabin.jsx"));
import "../rngmas.css";
import "../winter-missions.css";
import {
  winterChapterReady,
  winterRollChallengeHit,
  WINTER_ROLL_CHALLENGES,
} from "../winter-games.js";

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

export function RngmasEventNotice({ progress, onOpenShelf, navigate }) {
  const status = useRngmasStatus();
  const [open, setOpen] = React.useState(false);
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
              ? `${opened} / ${ADVENT_DAYS} ornaments · ${defeated} / ${RNGMAS_WEEKS.length} chapters`
              : `Advent tree, weekly path and a winter theme · ${rngmasRangeLabel()}`}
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
            <CalendarDays size={14} aria-hidden="true" /> Advent tree
          </h3>
          <p>
            Light one ornament each day from December 1. Claim before midnight
            UTC or lose it forever. The last ornament holds the Gingerbread
            aura, and on December 25 the RNGmas Star opens at the top of the
            tree.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <Clock3 size={14} aria-hidden="true" /> The weekly path
          </h3>
          <p>
            Five weekly stops. Complete each activity and claim the aura before
            the chapter ends. Each chapter awards a permanent aura, Snowcoins
            and boost charges.
          </p>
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

        <section className="rngmas-block">
          <h3>
            <ShoppingBag size={14} aria-hidden="true" /> Gift market
          </h3>
          <p>
            Spend Snowcoins on boost bundles, companion skins and exclusive
            auras. Everything is kept after the event ends.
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

        <p className="rngmas-fine">
          The event combines an advent calendar, weekly chapters, a gift market
          and cosmetics. It never touches the draw, the scoring tables, badge
          values or cooldowns. Every aura you earn is permanent, so a rebirth, a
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

function doorUnlocked(day, now) {
  const open = RNGMAS_START + (day - 1) * RNGMAS_DAY_MS;
  return now >= open;
}

function doorRewardLabel(door) {
  const reward = adventRewardFor(door.day);
  if (!reward) return "??";
  if (reward.ep) return formatEP(reward.ep);
  return reward.item?.name ?? "Aura";
}

function weekRulesTextFor(week) {
  if (week.metric === "purchases") {
    return "Buy from three distinct stalls in Shop → RNGmas, then claim before December 15 UTC. Each stall can be bought once.";
  }
  if (week.metric === "exchanged") {
    return "Exchange 100 Snowcoins in Shop → RNGmas, then claim before December 22 UTC. Coins earned from rolls do not count toward this goal.";
  }
  if (week.metric === "contains0") {
    return `Finish ${week.goal} main online rolls containing the digit 0 before December 29 UTC. Claim this chapter's aura when done.`;
  }
  if (week.metric === "rolls") {
    return `Finish ${week.goal} main online rolls before January 2 UTC. Claim this chapter's aura when done.`;
  }
  return "Progress comes from your primary online roll only. Auto-Roll counts. Claim before this chapter ends; there is no catch-up.";
}

function UnlockToast({ active, title, subtitle, onEnd }) {
  if (!active) return null;
  const [showing, setShowing] = React.useState(true);
  React.useEffect(() => {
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
/*  Winter Golem scene                                                */
/* ------------------------------------------------------------------ */

function WinterGolem({ record, goal }) {
  const defeated = record.damage >= goal;
  return (
    <div
      className="winter-golem-scene"
      data-armed={record.armed}
      data-finished={defeated}
      aria-hidden="true"
    >
      {defeated && (
        <div className="golem-particles" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="golem-particle"
              style={{
                "--delay": `${i * 0.1}s`,
                "--angle": `${(i * 30) % 360}deg`,
                "--distance": `${40 + (i % 3) * 20}px`,
              }}
            />
          ))}
        </div>
      )}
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

export function GolemSmash({
  progress,
  status,
  onSmash,
  onClaim,
  onAction,
  onGolemRoll,
  rollAvailable = true,
  rollWait = 0,
  rollElapsed = 0,
  pending,
}) {
  const week = status.week;
  if (!week) return null;
  const record = progress.rngmas.golems[week.id];
  const isGolem = week.metric === "damage";
  const count = winterChapterCount(progress.rngmas, week);
  const ready = count >= week.goal || winterChapterReady(progress.rngmas, week);
  const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
  if (isGolem)
    return (
      <section className="golem-compact" aria-label="Golem Smash">
        <div className="golem-compact-art">
          <WinterGolem record={record} goal={week.goal} />
        </div>
        <div className="golem-compact-main">
          <div className="golem-compact-heading">
            <div>
              <span className="eyebrow">
                CHAPTER {week.index} · {rngmasDateLabel(week.end)} UTC
              </span>
              <h3>{week.name}</h3>
            </div>
            <span>
              {record.defeated ? "Claimed" : ready ? "Ready" : "Live"}
            </span>
          </div>
          <div className="winter-mission-meter">
            <span>
              {formatEP(count)} / {formatEP(week.hp)} damage
            </span>
            <progress max={week.hp} value={count} aria-label="Golem damage" />
          </div>
          <div className="golem-compact-stats">
            <span>
              <strong>{formatEP(Math.max(0, week.hp - count))}</strong> HP left
            </span>
            <span>
              <strong>{record.strikes}</strong> strikes
            </span>
            <span>
              <strong>
                {record.lastNumber == null ? "—" : formatEP(record.lastNumber)}
              </strong>{" "}
              last hit
            </span>
            <span>
              <strong>{formatEP(GOLEM_SMASH_COST)} EP</strong> per strike
            </span>
          </div>
          <p>
            Each paid strike uses a normal online roll as damage (0–1,000,000).
            Its normal EP and cooldown still apply. Extra skill and offline
            rolls do not add damage. Average: 50 strikes / 5,000,000 EP.
          </p>
          {record.armed && !ready && (
            <p role="status">
              {record.queued ?? 1} prepaid strike
              {(record.queued ?? 1) === 1 ? "" : "s"} remaining. Your next
              online roll lands it.
            </p>
          )}
          {progress.pendingRoll && (
            <div className="golem-rolling" role="status">
              <strong>Rolling · damage lands when the reveal finishes</strong>
              <span>
                {Math.ceil(
                  Math.max(0, progress.pendingRoll.rollMS - rollElapsed) / 1000,
                )}
                s
              </span>
              <progress
                max={progress.pendingRoll.rollMS || 1}
                value={rollElapsed}
                aria-label="Strike roll reveal"
              />
              <small>
                If the reveal cannot finish, open Roll to retry the saved
                result.
              </small>
            </div>
          )}
          {!progress.pendingRoll &&
            !rollAvailable &&
            !ready &&
            !record.defeated && (
              <p role="status">
                {rollWait > 0
                  ? `Next roll ready in ${rollWait}s.`
                  : "Rolling is temporarily unavailable."}
              </p>
            )}
          <div className="golem-compact-actions">
            {!record.defeated && !ready && (
              <button
                type="button"
                className="primary-button"
                disabled={
                  pending ||
                  !rollAvailable ||
                  !!progress.pendingRoll ||
                  (!record.armed && progress.balance < GOLEM_SMASH_COST)
                }
                onClick={() => (onGolemRoll ? onGolemRoll() : onSmash?.(1))}
              >
                {record.armed
                  ? "Roll prepaid strike"
                  : `Roll strike · ${formatEP(GOLEM_SMASH_COST)} EP`}
              </button>
            )}
            <button
              type="button"
              className={ready ? "primary-button" : "secondary-button"}
              disabled={pending || !ready || record.defeated}
              onClick={onClaim}
            >
              {record.defeated
                ? "In your collection"
                : ready
                  ? `Claim ${aura.name}`
                  : "Reward locked"}
            </button>
          </div>
          <small>
            {aura.name} · {week.coins} Snowcoins · {week.charges}{" "}
            {passBoostById(week.boost).name} charges
          </small>
        </div>
      </section>
    );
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
          <section
            className="winter-roll-challenge"
            aria-label={`${week.name} roll challenge`}
          >
            <div>
              <strong>{WINTER_ROLL_CHALLENGES[week.id].title}</strong>
              <span>
                {record.rollMarks ?? 0} / {WINTER_ROLL_CHALLENGES[week.id].goal}
              </span>
            </div>
            <p>{WINTER_ROLL_CHALLENGES[week.id].description}</p>
            <progress
              value={record.rollMarks ?? 0}
              max={WINTER_ROLL_CHALLENGES[week.id].goal}
              aria-label="Roll challenge progress"
            />
            {record.lastNumber != null && (
              <small>
                Last roll: {formatEP(record.lastNumber)} ·{" "}
                {winterRollChallengeHit(week.id, record.lastNumber)
                  ? "matched the challenge"
                  : "not a match"}
              </small>
            )}
            <small>
              Main online rolls only. Auto-Roll counts. Extra skill and offline
              rolls do not. Claim before the chapter closes.
            </small>
            <a href={pathForPage("roll")}>Go to Roll →</a>
            {(record.gameRounds ?? 0) >= 10 && (
              <small>
                Your previously completed chapter challenge is still ready to
                claim.
              </small>
            )}
          </section>
          <strong className="winter-alternative-label">
            Alternative way to complete
          </strong>
          <div className="winter-mission-meter">
            <span>
              {formatEP(count)} / {formatEP(week.goal)}{" "}
              {isGolem
                ? "damage"
                : week.metric === "purchases"
                  ? "stalls"
                  : week.metric === "exchanged"
                    ? "Snowcoins exchanged"
                    : week.metric === "contains0"
                      ? "rolls with a 0"
                      : "rolls"}
            </span>
            <progress
              max={week.goal}
              value={count}
              aria-label={`${week.name} progress`}
            />
          </div>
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
          {!isGolem && (
            <p>
              The roll challenge above is an alternative route to the same
              reward. Both routes progress independently; the reward can only be
              claimed once.
            </p>
          )}
          <p>
            The calendar is separate: each door must be claimed on its own UTC
            day.
          </p>
        </li>
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Individual winter chapter                                         */
/* ------------------------------------------------------------------ */

function WinterChapter({ week, progress, status, onAction, onSmash, pending }) {
  const current = status.week?.id === week.id;
  const past = status.now >= week.end;
  const unlocked = status.now >= week.start && status.active;
  const collected = progress.rngmas.golems[week.id].defeated;
  const count = winterChapterCount(progress.rngmas, week);
  const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
  const [open, setOpen] = React.useState(current);
  React.useEffect(() => setOpen(current), [current]);
  const label = collected
    ? "Claimed"
    : current
      ? count >= week.goal || winterChapterReady(progress.rngmas, week)
        ? "Reward ready"
        : "Live now"
      : past
        ? "Chapter ended"
        : "Up next";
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
            onAction={onAction}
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
                <div className="week-countdown">
                  <Clock3 size={13} aria-hidden="true" />
                  Opens {rngmasDateLabel(week.start)} UTC
                </div>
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
                    : `Opens ${rngmasDateLabel(week.start)} UTC.`}
              </p>
            </div>
          </div>
        )}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/*  Odds Tree: 24 daily nodes + the top payout node                     */
/* ------------------------------------------------------------------ */

function OrnamentTrack({ record, status, onClaim, pending }) {
  const progress = ornamentProgress(record);
  const [awarded, setAwarded] = useState(null);
  if (!status.active && status.over) return null;
  const readyMilestone = ORNAMENT_MILESTONES.find(
    (entry) => !progress.claimed.includes(entry.id) && progress.lit >= entry.at,
  );
  return (
    <section
      className="rngmas-ornament-track winter-event"
      aria-label="Ornament reward track"
      data-testid="ornament-track"
    >
      <div className="rngmas-ornament-track-heading">
        <div>
          <p className="eyebrow">
            <Star size={13} aria-hidden="true" /> THE ORNAMENT TRACK
          </p>
          <h3>Every light counts</h3>
          <p>
            Each lit ornament also fills this track. Rewards are paid once and
            stay yours after the season.
          </p>
        </div>
        <span className="rngmas-ornament-track-count">
          <strong>{progress.lit}</strong> / 24 lit
        </span>
      </div>
      <p className="rngmas-ornament-track-forever">
        <Lock size={12} aria-hidden="true" /> Everything this track pays is
        permanent: EP and Snowcoins spend normally, boost charges wait on the
        Pass page, and the Golden Ticket and Frostfall theme stay after January
        2.
      </p>
      <progress
        className="rngmas-ornament-track-progress"
        max={24}
        value={Math.min(24, progress.lit)}
        aria-label={`${progress.lit} of 24 ornaments lit`}
      />
      <ol className="rngmas-ornament-track-stops">
        {ORNAMENT_MILESTONES.map((milestone) => {
          const claimed = progress.claimed.includes(milestone.id);
          const ready = !claimed && progress.lit >= milestone.at;
          return (
            <li
              key={milestone.id}
              data-claimed={claimed}
              data-ready={ready}
              data-upcoming={!claimed && !ready}
            >
              <span className="rngmas-ornament-track-gift" aria-hidden="true">
                {claimed ? <Check size={15} /> : <Gift size={15} />}
              </span>
              <div>
                <strong>{milestone.name}</strong>
                <small>
                  {milestone.at} ornaments · {milestone.blurb}
                </small>
              </div>
              <button
                type="button"
                className={ready ? "primary-button" : "secondary-button"}
                disabled={pending || claimed || !ready}
                onClick={async () => {
                  const result = await onClaim(milestone.id);
                  if (result === true) setAwarded(milestone.name);
                }}
              >
                {claimed
                  ? "Collected"
                  : ready
                    ? "Collect"
                    : `${Math.max(0, milestone.at - progress.lit)} left`}
              </button>
            </li>
          );
        })}
      </ol>
      {readyMilestone && (
        <p className="rngmas-ornament-track-ready" role="status">
          <Sparkles size={14} aria-hidden="true" /> {readyMilestone.name} is
          ready to collect.
        </p>
      )}
      {awarded && (
        <UnlockToast
          active
          title={`${awarded} collected`}
          subtitle="EP, Snowcoins and boost charges are in your wallet."
          onEnd={() => setAwarded(null)}
        />
      )}
    </section>
  );
}

export function AdventTree({ record, status, onClaim, pending, onMilestone }) {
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

  const [toast, setToast] = React.useState(null);

  // Tree layout: rows of decreasing width, so the set reads as one payout tree
  // that narrows toward the top node.
  const treeRows = [
    [1],
    [2, 3],
    [4, 5, 6],
    [7, 8, 9, 10],
    [11, 12, 13, 14, 15],
    [16, 17, 18, 19, 20, 21],
    [22, 23, 24],
  ];

  return (
    <section className="rngmas-advent-tree" aria-label="Odds tree">
      <div className="rngmas-section-heading">
        <div>
          <h2>
            <CalendarDays size={20} aria-hidden="true" />
            Odds Tree
          </h2>
          <p>
            One node opens each day from December 1, paying a drop from the roll
            table. Claim before midnight UTC or the node rerolls without you.
          </p>
        </div>
        <span className="rngmas-section-stat">
          {opened} / {ADVENT_DAYS} nodes
        </span>
      </div>

      <div className="rngmas-tree-container">
        {treeRows.map((row, rowIndex) => (
          <div key={rowIndex} className="rngmas-tree-row">
            {row.map((day) => {
              const isUnlocked = doorUnlocked(day, now);
              const isClaimed = claimed.has(day);
              const canClaim = claimable.has(day);
              const state = adventDoorAt(day, now);
              const isMissed = state.missed && !isClaimed;
              return (
                <button
                  type="button"
                  key={day}
                  className={`rngmas-ornament ${
                    isClaimed ? "is-claimed" : ""
                  } ${canClaim ? "is-open" : ""} ${isMissed ? "is-missed" : ""} ${
                    !isUnlocked ? "" : "is-unlocked"
                  }`}
                  disabled={!isUnlocked || !canClaim || pending}
                  onClick={() => {
                    if (canClaim && !isClaimed) {
                      const result = onClaim(day);
                      if (result && typeof result.then === "function") {
                        void result.then((success) => {
                          if (success) {
                            const reward = doorRewardLabel(
                              ADVENT_DOORS.find((d) => d.day === day),
                            );
                            setToast({
                              title: `Node ${day} opened`,
                              subtitle: reward,
                            });
                          }
                        });
                      }
                    }
                  }}
                  aria-label={
                    "Odds node " +
                    day +
                    (isClaimed
                      ? ", lit"
                      : canClaim
                        ? ", ready to light"
                        : isMissed
                          ? ", missed"
                          : ", locked until " + rngmasDateLabel(state.open))
                  }
                >
                  <span className="rngmas-ornament-number">{day}</span>
                  {isClaimed ? (
                    <Check size={10} />
                  ) : canClaim ? (
                    <Gift size={10} />
                  ) : (
                    <Lock size={9} />
                  )}
                </button>
              );
            })}
          </div>
        ))}
        <div className="rngmas-tree-trunk" />
      </div>

      {!status.over && (
        <div className="rngmas-tree-countdown">
          <Clock3 size={13} aria-hidden="true" />
          {status.upcoming
            ? `First node opens in ${waitText(status.startsInMs)}`
            : `Next node opens in ${waitText(
                Math.max(
                  0,
                  Math.floor(now / RNGMAS_DAY_MS) * RNGMAS_DAY_MS +
                    RNGMAS_DAY_MS -
                    now,
                ),
              )} (UTC daily reset)`}
        </div>
      )}

      {onMilestone && (
        <OrnamentTrack
          record={record}
          status={status}
          onClaim={onMilestone}
          pending={pending}
        />
      )}

      {/* The final node: the highest payout on the tree. */}
      <button
        type="button"
        className={`rngmas-star ${
          finaleClaimed ? "is-claimed" : ""
        } ${finale.openNow && !finaleClaimed ? "is-open" : ""}`}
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
          "Solstice node" +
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
        <span className="rngmas-star-art" aria-hidden="true">
          <Star size={28} />
        </span>
        <span className="rngmas-star-copy">
          <strong>Solstice node · top payout</strong>
          <small>
            {finaleClaimed
              ? "The top node paid out. Forever."
              : finale.openNow
                ? "Open the node and claim the limited aura."
                : finale.missed
                  ? "Missed · this node closed at midnight UTC."
                  : "Opens December 25 · " +
                    waitText(Math.max(0, finale.open - now))}
          </small>
        </span>
        <span className="rngmas-star-aura" aria-hidden="true">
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
/*  Advent calendar grid (kept for render tests)                      */
/* ------------------------------------------------------------------ */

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
            One door unlocks each day from December 1. Claim it before midnight
            UTC or lose it forever.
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
            <small>not opened</small>
          </span>
        </div>
      )}

      {!status.over && (
        <WinterCountdown
          until={
            status.upcoming
              ? status.start
              : Math.floor(now / RNGMAS_DAY_MS) * RNGMAS_DAY_MS + RNGMAS_DAY_MS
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
          const isRecovery = state.recovery && !isClaimed;
          return (
            <button
              type="button"
              key={door.day}
              className={`advent-door-card ${
                isClaimed ? "is-claimed" : ""
              } ${canClaim ? "is-open" : ""} ${isMissed ? "is-missed" : ""} ${isRecovery ? "is-recovery" : ""} ${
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
                    ? ", ready"
                    : isMissed
                      ? ", missed"
                      : `, opens ${rngmasDateLabel(
                          RNGMAS_START + (door.day - 1) * RNGMAS_DAY_MS,
                        )} UTC`)
              }
            >
              <div className="rngmas-flip-wrap">
                <div
                  className={`rngmas-flip-card ${isClaimed ? "is-flipped" : ""}`}
                >
                  <div className="rngmas-flip-face">
                    <div className="rngmas-flip-seal">
                      {isClaimed ? (
                        <Check size={14} />
                      ) : canClaim ? (
                        <Snowflake size={14} />
                      ) : (
                        door.day
                      )}
                    </div>
                  </div>
                  <div className="rngmas-flip-face rngmas-flip-face--back">
                    <div className="rngmas-flip-reward">
                      {isClaimed ? "Claimed" : doorRewardLabel(door)}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
        <button
          type="button"
          className={`advent-star ${
            finaleClaimed ? "is-claimed" : ""
          } ${claimable.has(ADVENT_FINALE.day) ? "is-open" : ""} ${
            !doorUnlocked(ADVENT_FINALE.day, now) ? "" : "is-unlocked"
          }`}
          disabled={
            !claimable.has(ADVENT_FINALE.day) || finaleClaimed || pending
          }
          onClick={() => {
            if (claimable.has(ADVENT_FINALE.day) && !finaleClaimed) {
              const result = onClaim(ADVENT_FINALE.day);
              if (result && typeof result.then === "function") {
                void result.then((success) => {
                  if (success) {
                    setToast({
                      title: "The RNGmas Star is yours",
                      subtitle: doorRewardLabel(ADVENT_FINALE),
                    });
                  }
                });
              }
            }
          }}
          aria-label={
            "Advent door " +
            ADVENT_FINALE.day +
            (finaleClaimed ? ", opened" : ", the star")
          }
        >
          <span className="advent-door-number" aria-hidden="true">
            ★
          </span>
          <span className="advent-door-state" aria-hidden="true">
            {finaleClaimed ? <Check size={14} /> : <Star size={14} />}
          </span>
        </button>
      </div>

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
/*  Weekly Path: 5 chapter stops                                      */
/* ------------------------------------------------------------------ */

export function WeeklyPath({ progress, status, onAction, onSmash, pending }) {
  const now = status.now;
  const record = progress.rngmas;
  const defeatedCount = Object.values(record.golems ?? {}).filter(
    (entry) => entry.defeated,
  ).length;

  return (
    <section className="rngmas-weekly-path" aria-label="Weekly chapters">
      <div className="rngmas-section-heading">
        <div>
          <h2>
            <Clock3 size={20} aria-hidden="true" />
            The Weekly Path
          </h2>
          <p>
            Five weekly stops. Complete each activity and claim the aura before
            the chapter ends.
          </p>
        </div>
        <span className="rngmas-section-stat">
          {defeatedCount} / {RNGMAS_WEEKS.length} chapters claimed
        </span>
      </div>

      <div className="rngmas-path-line">
        {RNGMAS_WEEKS.map((week, index) => {
          const current = status.week?.id === week.id;
          const past = now >= week.end;
          const collected = record.golems[week.id].defeated;
          const count = winterChapterCount(record, week);
          const ready = count >= week.goal || winterChapterReady(record, week);
          const isLast = index === RNGMAS_WEEKS.length - 1;
          return (
            <div key={week.id} className="rngmas-path-stop">
              <div className="rngmas-path-node">
                <div
                  className={`rngmas-path-marker ${
                    collected ? "is-complete" : current ? "is-current" : ""
                  }`}
                >
                  {collected ? (
                    <Check size={12} />
                  ) : current ? (
                    <Snowflake size={12} />
                  ) : (
                    String(week.index)
                  )}
                </div>
              </div>
              {!isLast && (
                <div
                  className={`rngmas-path-connector ${
                    collected ? "is-lit" : ""
                  }`}
                />
              )}
              <div className="rngmas-path-info">
                <div className="rngmas-path-header">
                  <span className="rngmas-path-week">Chapter {week.index}</span>
                  <span className="rngmas-path-dates">
                    {rngmasDateLabel(week.start)} – {rngmasDateLabel(week.end)}{" "}
                    UTC
                  </span>
                </div>
                <h3 className="rngmas-path-title">{week.name}</h3>
                <p className="rngmas-path-blurb">{week.blurb}</p>
                <div className="rngmas-path-progress">
                  <span>
                    {formatEP(count)} / {formatEP(week.goal)}
                  </span>
                  <span>
                    {collected
                      ? "Claimed"
                      : ready
                        ? "Ready to claim"
                        : past
                          ? "Ended"
                          : "In progress"}
                  </span>
                </div>
                <progress
                  className="rngmas-path-bar"
                  max={week.goal}
                  value={count}
                  aria-label={`${week.name} progress`}
                />
                <div className="rngmas-path-actions">
                  {current && !collected && ready && (
                    <button
                      type="button"
                      className="primary-button"
                      disabled={pending}
                      onClick={() =>
                        onAction(
                          { type: "claim-winter-week" },
                          `${
                            RNGMAS_COSMETICS_BY_ID.get(week.reward)?.name
                          }, ${week.coins} Snowcoins and boost charges claimed.`,
                        )
                      }
                    >
                      Claim {RNGMAS_COSMETICS_BY_ID.get(week.reward)?.name}
                    </button>
                  )}
                  {current && !collected && !ready && (
                    <button
                      type="button"
                      className="secondary-button"
                      disabled={
                        pending ||
                        week.metric !== "damage" ||
                        progress.balance < GOLEM_SMASH_COST ||
                        !!progress.pendingRoll
                      }
                      onClick={() => onSmash?.(week.id)}
                    >
                      Prepare strike · {formatEP(GOLEM_SMASH_COST)} EP
                    </button>
                  )}
                  {collected && (
                    <span className="rngmas-path-claimed">
                      <Check size={11} /> Claimed
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rngmas-path-chapters">
        {RNGMAS_WEEKS.map((week) => (
          <WinterChapter
            key={week.id}
            week={week}
            progress={progress}
            status={status}
            onAction={onAction}
            onSmash={onSmash}
            pending={pending}
          />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Winter chapters (kept for the WinterTasks page)                   */
/* ------------------------------------------------------------------ */

const CHAPTER_SCENES = {
  hollow: {
    icon: Hammer,
    place: "The frostbound forge",
    detail: "Prepare a strike and send your next roll into the ice.",
  },
  ember: {
    icon: ShoppingBag,
    place: "The lantern market",
    detail: "Deliver even-numbered rolls to the lantern market.",
  },
  frost: {
    icon: Snowflake,
    place: "The ice exchange",
    detail: "Stamp the exchange ledger with rolls ending in 5.",
  },
  golem: {
    icon: Gift,
    place: "The gift workshop",
    detail: "Find matching digits to wrap the presents.",
  },
  newyear: {
    icon: Sparkles,
    place: "The midnight observatory",
    detail: "Light the countdown with your highest rolls.",
  },
};

export function WinterChapters({
  progress,
  status,
  onAction,
  onSmash,
  pending,
  selectedWeek,
  onSelectWeek,
  onFestival,
  onGolemRoll,
  rollAvailable,
  rollWait,
  rollElapsed,
}) {
  const selected = RNGMAS_WEEKS.find((week) => week.id === selectedWeek);
  if (!selected)
    return (
      <section className="winter-chapter-hub" aria-label="Weekly chapters">
        <header className="winter-chapter-hub-heading">
          <p className="eyebrow">THE WINTER ITINERARY</p>
          <h2>Five weeks, five little worlds</h2>
          <p>
            Step inside a chapter for its activity, rules and rewards. Each
            reward is available only during its own UTC window.
          </p>
        </header>
        <div className="winter-chapter-cards">
          {RNGMAS_WEEKS.map((week) => {
            const scene = CHAPTER_SCENES[week.id];
            const Icon = scene.icon;
            const record = progress.rngmas.golems[week.id];
            const current = status.week?.id === week.id;
            const count = winterChapterCount(progress.rngmas, week);
            const label = record.defeated
              ? "Claimed"
              : current
                ? count >= week.goal ||
                  winterChapterReady(progress.rngmas, week)
                  ? "Reward ready"
                  : "Live now"
                : status.now >= week.end
                  ? "Ended"
                  : "Upcoming";
            return (
              <a
                key={week.id}
                href={`?event=rngmas&week=${week.id}`}
                onClick={(event) => {
                  if (
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !event.shiftKey &&
                    !event.altKey
                  ) {
                    event.preventDefault();
                    onSelectWeek?.(week.id);
                  }
                }}
                className="winter-chapter-card"
                data-scene={week.id}
              >
                <span className="winter-chapter-card-icon">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span className="winter-chapter-card-copy">
                  <small>
                    CHAPTER {week.index} · {rngmasDateLabel(week.start)} –{" "}
                    {rngmasDateLabel(week.end)} UTC
                  </small>
                  <strong>{week.name}</strong>
                  <span>{scene.place}</span>
                </span>
                <span className="winter-chapter-card-state">
                  {label} <span aria-hidden="true">↗</span>
                </span>
              </a>
            );
          })}
        </div>
      </section>
    );
  const scene = CHAPTER_SCENES[selected.id];
  const Icon = scene.icon;
  const current = status.week?.id === selected.id && status.active;
  const collected = progress.rngmas.golems[selected.id].defeated;
  const past = status.now >= selected.end;
  const aura = RNGMAS_COSMETICS_BY_ID.get(selected.reward);
  const events = [...WINTER_GATHERINGS, ...WINTER_ROTATIONS]
    .filter((event) => event.start < selected.end && event.end > selected.start)
    .sort((a, b) => a.start - b.start);
  const eventDate = (at) =>
    new Date(at).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "UTC",
    });
  return (
    <section
      className="winter-chapter-page"
      data-scene={selected.id}
      aria-label={`${selected.name} chapter`}
    >
      <button
        type="button"
        className="winter-chapter-back"
        onClick={() => onSelectWeek?.(null)}
      >
        ← All weekly chapters
      </button>
      <header className="winter-chapter-hero">
        <div className="winter-chapter-hero-art" aria-hidden="true">
          <Icon size={58} />
          <span>✦</span>
          <span>✧</span>
        </div>
        <div>
          <p className="eyebrow">
            CHAPTER {selected.index} · {rngmasDateLabel(selected.start)} –{" "}
            {rngmasDateLabel(selected.end)} UTC
          </p>
          <h2>{selected.name}</h2>
          <p>{scene.detail}</p>
          <strong>
            {collected
              ? "Reward claimed"
              : current
                ? "Live now"
                : past
                  ? "Chapter ended"
                  : "Coming soon"}
          </strong>
        </div>
      </header>
      <div className="winter-chapter-page-body">
        {current ? (
          <GolemSmash
            progress={progress}
            status={status}
            onSmash={onSmash}
            onGolemRoll={onGolemRoll}
            rollAvailable={rollAvailable}
            rollWait={rollWait}
            rollElapsed={rollElapsed}
            onAction={onAction}
            pending={pending}
            onClaim={() =>
              onAction(
                { type: "claim-winter-week" },
                `${aura.name}, ${selected.coins} Snowcoins and boost charges claimed.`,
              )
            }
          />
        ) : (
          <div className="winter-chapter-preview">
            <NumberBox value="2026" tier="rare" aura={aura.id} compact />
            <div>
              <h3>{aura.name}</h3>
              <p>{selected.blurb}</p>
              <p>
                {selected.coins} Snowcoins · {selected.charges}{" "}
                {passBoostById(selected.boost).name} charges
                {selected.ep ? ` · ${formatEP(selected.ep)} EP` : ""}
              </p>
              <p>
                {collected
                  ? "Your reward is kept forever."
                  : past
                    ? "This chapter's claim window has closed."
                    : `Opens ${rngmasDateLabel(selected.start)} UTC.`}
              </p>
            </div>
          </div>
        )}
        {(selected.metric === "purchases" ||
          selected.metric === "exchanged") && (
          <a
            className="winter-chapter-service"
            href={pathForSubpage("shop", "rngmas")}
          >
            Visit the market &amp; exchange in Shop →
          </a>
        )}
        <section
          className="winter-chapter-events"
          aria-label="Gatherings and commissions in this chapter"
        >
          <p className="eyebrow">AROUND THE VILLAGE</p>
          <h3>Also happening this week</h3>
          <p>
            These gatherings and commissions have their own UTC windows, which
            may cross chapter boundaries.
          </p>
          <ul>
            {events.map((event) => (
              <li key={event.id}>
                <span>
                  <strong>{event.name}</strong>
                  <small>
                    {event.group === "rotation" ? "Commission" : "Gathering"} ·{" "}
                    {eventDate(event.start)} – {eventDate(event.end)} UTC
                  </small>
                </span>
                <span>
                  {status.now < event.start
                    ? "Upcoming"
                    : status.now >= event.end
                      ? "Ended"
                      : "Live"}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="secondary-button"
            onClick={onFestival}
          >
            Open missions &amp; live events
          </button>
        </section>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Gift Market: spend Snowcoins                                      */
/* ------------------------------------------------------------------ */

export function GiftMarket({ progress, status, onAction, pending }) {
  const record = progress.rngmas;
  const index = status.week?.index ?? 0;
  const exchanged = record.snowcoinsExchanged ?? 0;
  const [amount, setAmount] = useState("1");
  const quantity = Number(amount);
  const exchangeAllowed =
    status.active &&
    index >= 3 &&
    Number.isInteger(quantity) &&
    quantity > 0 &&
    quantity <= SNOWCOIN_EXCHANGE_CAP - exchanged &&
    progress.balance >= quantity * SNOWCOIN_EXCHANGE_EP;

  return (
    <section className="rngmas-gift-market" aria-label="Gift market">
      <div className="rngmas-section-heading">
        <div>
          <h2>
            <ShoppingBag size={20} aria-hidden="true" />
            Gift Market
          </h2>
          <p>
            Open throughout RNGmas. New stalls arrive each week and stay open
            until January 2 UTC; no offer disappears early. Each purchase is
            once per event.
          </p>
        </div>
        <span className="rngmas-section-stat">
          {(record.snowcoins ?? 0).toLocaleString("en-US")} Snowcoins
        </span>
      </div>

      <div
        className="winter-stamps"
        aria-label={`${(record.marketPurchases ?? []).filter((id) => ACTIVE_WINTER_MARKET.some((item) => item.id === id)).length} of ${ACTIVE_WINTER_MARKET.length} stalls visited`}
      >
        {ACTIVE_WINTER_MARKET.map((item) => (
          <span
            key={item.id}
            data-earned={(record.marketPurchases ?? []).includes(item.id)}
            title={item.name}
          >
            <ShoppingBag size={14} aria-hidden="true" />
          </span>
        ))}
        <p>Market stalls visited</p>
      </div>
      <div className="rngmas-market-grid">
        {ACTIVE_WINTER_MARKET.map((item) => {
          const bought = (record.marketPurchases ?? []).includes(item.id);
          const boost =
            item.aura || item.cosmetic ? null : passBoostById(item.boost);
          const affordable = (record.snowcoins ?? 0) >= item.price;
          return (
            <article
              key={item.id}
              className={`rngmas-gift-item ${
                bought ? "is-bought" : ""
              } ${!affordable ? "is-unaffordable" : ""}`}
            >
              <div className="rngmas-gift-art">
                {item.cosmetic ? (
                  <PetIcon pet="axolotl" skin="polar" size={48} />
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
              </div>
              <div className="rngmas-gift-info">
                <h4>{item.name}</h4>
                <p>
                  {item.aura || item.cosmetic
                    ? "Exclusive to this winter market. Kept forever, including after resets."
                    : boost.blurb}
                </p>
                <div className="rngmas-gift-meta">
                  <span>{item.price} Snowcoins</span>
                  {!item.aura && !item.cosmetic && (
                    <span>
                      ×{item.charges ?? 1} {passBoostById(item.boost).name}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="secondary-button"
                disabled={
                  pending ||
                  !status.active ||
                  index < winterMarketUnlockWeek(item) ||
                  bought ||
                  !affordable
                }
                onClick={() =>
                  onAction(
                    { type: "winter-market-buy", id: item.id },
                    `${item.name} claimed.`,
                  )
                }
              >
                {bought
                  ? "Claimed"
                  : index < winterMarketUnlockWeek(item)
                    ? `Opens ${rngmasDateLabel(RNGMAS_WEEKS[winterMarketUnlockWeek(item) - 1].start)} UTC`
                    : `Buy ${item.name}${boost ? ` ×${item.charges ?? 1}` : ""} · ${item.price} coins`}
              </button>
            </article>
          );
        })}
      </div>

      <div className="rngmas-exchange-desk">
        <h3>EP → Snowcoins</h3>
        <p>
          1 Snowcoin costs {formatEP(SNOWCOIN_EXCHANGE_EP)} EP. One-way
          conversion, no refunds. Maximum {SNOWCOIN_EXCHANGE_CAP} converted
          during the event.
        </p>
        <div className="rngmas-exchange-control">
          <span>
            {exchanged} / {SNOWCOIN_EXCHANGE_CAP} converted
          </span>
          <label>
            Snowcoins to exchange{" "}
            <input
              aria-label="Snowcoins to exchange"
              type="number"
              min="1"
              max={SNOWCOIN_EXCHANGE_CAP - exchanged}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="secondary-button"
            disabled={pending || !exchangeAllowed}
            onClick={() =>
              onAction(
                { type: "winter-exchange", amount: quantity },
                `${quantity} Snowcoins exchanged for EP.`,
              )
            }
          >
            Exchange EP for Snowcoins
          </button>
        </div>
        {!status.active || index < 3 ? (
          <p>Exchange opens December 15 UTC.</p>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Village Now: live activity                                        */
/* ------------------------------------------------------------------ */

export function VillageNow({ progress, status, onAction, pending }) {
  const festival = progress.rngmas.festival;
  const now = status.now;
  const events = [...WINTER_GATHERINGS, ...WINTER_ROTATIONS];
  const schedule = winterSchedule(events, now);
  const current = schedule.active[0];
  const upcoming = schedule.upcoming[0];
  if (!current && !upcoming) return null;

  const currentState = current
    ? {
        count: winterFestivalCount(festival, current),
        claimed: current.start
          ? Boolean(festival.live?.[current.id]?.claimed)
          : Boolean(festival.claimed?.includes(current.id)),
        open: now >= current.start && now < current.end,
      }
    : null;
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
    <section className="rngmas-village-now" aria-label="Village now">
      <div className="rngmas-section-heading">
        <div>
          <h3>
            <Snowflake size={15} aria-hidden="true" />
            Village now
          </h3>
          <p>
            One village activity is open each day. It counts toward your next
            primary online roll.
          </p>
        </div>
        <span className="rngmas-section-stat">
          {current
            ? `Until ${rngmasDateLabel(current.end)} UTC`
            : "No activity open"}
        </span>
      </div>

      {current && (
        <article className="rngmas-village-card">
          <div className="rngmas-village-motif">
            <WinterMotif
              motif={current.motif ?? "parcel"}
              size={40}
              aria-hidden="true"
            />
          </div>
          <div className="rngmas-village-body">
            <div className="rngmas-village-top">
              <strong>{current.name}</strong>
              <span className="rngmas-village-state">
                {currentState.claimed
                  ? "Claimed"
                  : ready
                    ? "Ready to claim"
                    : currentState.open
                      ? "Open"
                      : "Closed"}
              </span>
            </div>
            <p className="rngmas-village-blurb">{current.description}</p>
            <div className="rngmas-village-progress">
              <label className="rngmas-village-progress-label">
                {currentState.count} / {current.goal}
              </label>
              <progress
                className="rngmas-village-progress-bar"
                max={current.goal}
                value={currentState.count}
                aria-label={`${current.name} progress`}
              />
            </div>
            <div className="rngmas-village-actions">
              <div className="rngmas-village-countdown">
                <Clock3 size={12} aria-hidden="true" />
                Closes {rngmasDateLabel(current.end)} UTC
              </div>
              {claimableNow && (
                <button
                  type="button"
                  className="primary-button rngmas-village-claim"
                  onClick={() => {
                    onAction(
                      {
                        type: "winter-special-claim",
                        id: current.id,
                      },
                      `${current.name} claimed.`,
                    );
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
        <p className="rngmas-village-upcoming">
          <Clock3 size={12} aria-hidden="true" />
          <span>{upcomingLabel}</span>
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Main shelf — ordered hub                                          */
/* ------------------------------------------------------------------ */

export default function RngmasShelf({ progress, onAction, notify, navigate }) {
  const status = useRngmasStatus();
  const [pending, setPending] = useState(false);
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
        : `Ornament ${day} lit.`,
    );

  const claimMilestone = (id) => {
    const milestone = ornamentMilestoneFor(id);
    return run(
      { type: "claim-ornament-milestone", id },
      milestone
        ? `${milestone.name} collected — rewards are in your wallet.`
        : "Ornament milestone collected.",
    );
  };

  const [view, setView] = useState("calendar");
  const record = progress.rngmas;
  return (
    <section
      className="shop-category rngmas-shelf winter-event"
      id="shop-rngmas"
      tabIndex={-1}
    >
      <WinterEventHeader status={status} heading="h1" />
      <WinterEventGuide status={status} />
      <div className="winter-shelf-wallet" aria-label="Your winter progress">
        <span>
          <strong>
            {record.claimed?.length ?? 0} / {ADVENT_DAYS}
          </strong>{" "}
          ornaments lit
        </span>
        <span>
          <strong>
            {
              Object.values(record.golems ?? {}).filter(
                (entry) => entry.defeated,
              ).length
            }{" "}
            / {RNGMAS_WEEKS.length}
          </strong>{" "}
          chapters claimed
        </span>
        <span>
          <strong>{(record.snowcoins ?? 0).toLocaleString("en-US")}</strong>{" "}
          Snowcoins
        </span>
      </div>
      <nav
        className="festival-tabs winter-shop-tabs"
        aria-label="RNGmas shop sections"
      >
        {[
          ["calendar", "Advent tree"],
          ["rewards", "Rewards"],
          ["cabin", "Gift cabin"],
          ["market", "Market & exchange"],
        ].map(([id, label]) => (
          <button
            type="button"
            className="secondary-button"
            key={id}
            aria-pressed={view === id}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="rngmas-hub-section winter-shop-content">
        {view === "calendar" && (
          <AdventTree
            record={record}
            status={status}
            onClaim={claim}
            onMilestone={claimMilestone}
            pending={pending}
          />
        )}
        {view === "rewards" && (
          <WinterFestival
            progress={progress}
            status={status}
            onAction={run}
            pending={pending}
            collectionOnly
            onNavigate={navigate}
          />
        )}
        {view === "cabin" && (
          <Suspense fallback={<p className="shop-note">Opening the cabin…</p>}>
            <GiftCabin
              record={record}
              status={status}
              pending={pending}
              onClose={() => setView("calendar")}
              onOpen={(giftId) =>
                run({ type: "winter-cabin-gift", giftId }, "Present opened!")
              }
            />
          </Suspense>
        )}
        {view === "market" && (
          <GiftMarket
            progress={progress}
            status={status}
            onAction={run}
            pending={pending}
          />
        )}
      </div>
      <p className="rngmas-shelf-fine">
        <a href={`${pathForPage("tasks")}?event=rngmas`}>
          Explore weekly chapters and missions in Tasks →
        </a>
      </p>
    </section>
  );
}
