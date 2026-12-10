import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Check, Coins, FastForward, Sparkles, Ticket, Zap } from "lucide-react";
import {
  CHEST_DIGIT_COUNT,
  chestById,
  chestDigitLabel,
  describeGrantedReward,
  formatChestNumber,
  numberToChestDigits,
  tierLabel,
} from "../chests.js";
import { useFormatEP } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import { CreatureIcon } from "./game-icons.jsx";
import NumberBox from "./NumberBox.jsx";
import "../chests.css";

const SPARK_SEEDS = [
  { x: 10, dx: -38, dy: -98, delay: 0.01, size: 4 },
  { x: 16, dx: -28, dy: -128, delay: 0.0, size: 5 },
  { x: 23, dx: -20, dy: -152, delay: 0.05, size: 4 },
  { x: 29, dx: -16, dy: -116, delay: 0.13, size: 3 },
  { x: 34, dx: -12, dy: -168, delay: 0.02, size: 6 },
  { x: 40, dx: -8, dy: -140, delay: 0.16, size: 3 },
  { x: 45, dx: -5, dy: -182, delay: 0.07, size: 4 },
  { x: 50, dx: 0, dy: -196, delay: 0.04, size: 6 },
  { x: 52, dx: 4, dy: -162, delay: 0.14, size: 4 },
  { x: 55, dx: 8, dy: -180, delay: 0.03, size: 5 },
  { x: 61, dx: 12, dy: -146, delay: 0.18, size: 3 },
  { x: 66, dx: 16, dy: -164, delay: 0.08, size: 4 },
  { x: 71, dx: 22, dy: -124, delay: 0.15, size: 3 },
  { x: 77, dx: 24, dy: -144, delay: 0.04, size: 6 },
  { x: 84, dx: 30, dy: -118, delay: 0.09, size: 4 },
  { x: 90, dx: 40, dy: -96, delay: 0.06, size: 4 },
  { x: 38, dx: -24, dy: -102, delay: 0.21, size: 3 },
  { x: 62, dx: 26, dy: -104, delay: 0.2, size: 3 },
];

const UNLOCK_CHARGING_BASE_MS = {
  common: 440,
  uncommon: 500,
  rare: 600,
  epic: 720,
  anomaly: 860,
  mythic: 1020,
  godly: 1200,
};
const UNLOCK_RUMBLING_BASE_MS = {
  common: 580,
  uncommon: 680,
  rare: 820,
  epic: 1040,
  anomaly: 1260,
  mythic: 1540,
  godly: 1860,
};
const UNLOCK_BURSTING_BASE_MS = {
  common: 540,
  uncommon: 580,
  rare: 640,
  epic: 720,
  anomaly: 800,
  mythic: 900,
  godly: 1020,
};

export function rewardSuspenseBonusMs(granted) {
  if (!granted) return 0;
  if (granted.kind === "aura") return 920;
  if (granted.kind === "season-aura") return 880;
  if (granted.kind === "pet") return 860;
  if (granted.kind === "shop-aura") return 760;
  if (granted.kind === "chest") return 560;
  if (granted.kind === "ep" && granted.variant === "cache") return 420;
  if (granted.kind === "boost") return 280;
  if (granted.kind === "skip") return 240;
  if (granted.kind === "bpep") return 180;
  if (granted.kind === "ep" && granted.duplicateOf) return 320;
  if (granted.kind === "ep") {
    if (granted.ep >= 4_000_000) return 680;
    if (granted.ep >= 1_000_000) return 440;
    if (granted.ep >= 250_000) return 220;
  }
  return 0;
}

export function chestUnlockTimings(
  pendingChest,
  { seasonal = false, reduced = false } = {},
) {
  if (reduced) {
    return {
      chargeMs: REDUCED_CHARGING_MS,
      rumbleMs: REDUCED_RUMBLING_MS,
      burstMs: REDUCED_BURSTING_MS,
      totalMs: REDUCED_CHARGING_MS + REDUCED_RUMBLING_MS + REDUCED_BURSTING_MS,
    };
  }
  const tier = pendingChest?.tier ?? "common";
  const bonusMs = rewardSuspenseBonusMs(pendingChest?.granted);
  const chargeMs =
    (UNLOCK_CHARGING_BASE_MS[tier] ?? 560) + Math.round(bonusMs * 0.25);
  const rumbleMs =
    (UNLOCK_RUMBLING_BASE_MS[tier] ?? 820) +
    Math.round(bonusMs * 0.75) +
    (seasonal ? 120 : 0);
  const burstMs =
    (UNLOCK_BURSTING_BASE_MS[tier] ?? 640) +
    (bonusMs >= 500 ? 140 : 0) +
    (seasonal ? 60 : 0);
  return {
    chargeMs,
    rumbleMs,
    burstMs,
    totalMs: chargeMs + rumbleMs + burstMs,
  };
}

const REDUCED_CHARGING_MS = 90;
const REDUCED_RUMBLING_MS = 110;
const REDUCED_BURSTING_MS = 120;

const SINGLE_SPIN_MS = 620;
const ALL_STAGGER_MS = 105;
const IDLE_NUDGE_MS = 2000;

function buildDrumStrip(targetDigit, index) {
  const laps = 2 + (index % 2);
  const startOffset = (index * 3 + 2) % 10;
  const cells = [];
  for (let step = 0; step < laps * 10; step += 1) {
    cells.push(String((startOffset + step) % 10));
  }
  const leadDigit = targetDigit === 10 ? 9 : (targetDigit + 9) % 10;
  if (cells.at(-1) !== String(leadDigit)) {
    cells.push(String(leadDigit));
  }
  cells.push(chestDigitLabel(targetDigit));
  return cells;
}

function neighborDigit(digit, delta) {
  if (digit === 10) return delta < 0 ? "9" : "0";
  return String((digit + delta + 10) % 10);
}

function prefersReducedMotion() {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function DigitColumn({
  index,
  digit,
  revealed,
  spinning,
  spinMs,
  lockedFlash,
  highlightTier,
  nudge = false,
  disabled,
  onSpin,
}) {
  const strip = useMemo(() => buildDrumStrip(digit, index), [digit, index]);
  const [stripActive, setStripActive] = useState(false);

  useEffect(() => {
    if (!spinning) {
      setStripActive(false);
      return;
    }
    let rafA = 0;
    let rafB = 0;
    rafA = requestAnimationFrame(() => {
      rafB = requestAnimationFrame(() => setStripActive(true));
    });
    return () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
    };
  }, [spinning]);

  const stopIndex = strip.length - 1;
  const digitText = chestDigitLabel(digit);
  const stateLabel = revealed
    ? `Column ${index + 1}: ${digitText}`
    : spinning
      ? `Column ${index + 1}: spinning`
      : `Spin column ${index + 1}`;

  return (
    <button
      type="button"
      data-slot-index={index}
      data-testid={`chest-digit-${index}`}
      className={[
        "chest-digit-col",
        revealed ? "is-revealed" : "",
        spinning ? "is-spinning" : "",
        lockedFlash ? "is-lock-flash" : "",
        nudge ? "is-nudge" : "",
        highlightTier ? `is-tier-${highlightTier}` : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={stateLabel}
      aria-pressed={revealed}
      disabled={disabled || revealed || spinning}
      onClick={() => onSpin(index)}
    >
      {nudge && (
        <span className="chest-click-prompt" aria-hidden="true">
          Click!
        </span>
      )}
      <span className="chest-digit-pip" aria-hidden="true" />
      <span className="chest-digit-window" aria-hidden="true">
        {spinning ? (
          <span
            className={`chest-digit-strip ${stripActive ? "is-running" : ""}`}
            style={{
              "--strip-steps": stopIndex,
              "--spin-ms": `${spinMs}ms`,
            }}
          >
            {strip.map((value, step) => (
              <span
                key={step}
                className={`chest-digit-cell ${value.length > 1 ? "is-wide" : ""}`}
              >
                {value}
              </span>
            ))}
          </span>
        ) : revealed ? (
          <span className="chest-digit-locked">
            <span className="chest-digit-ghost is-top">
              {neighborDigit(digit, -1)}
            </span>
            <span
              className={`chest-digit-value ${digitText.length > 1 ? "is-wide" : ""}`}
            >
              {digitText}
            </span>
            <span className="chest-digit-ghost is-bottom">
              {neighborDigit(digit, 1)}
            </span>
          </span>
        ) : (
          <span className="chest-digit-idle">
            <span className="chest-digit-ghost is-top">
              {(index * 2 + 7) % 10}
            </span>
            <span className="chest-digit-q">?</span>
            <span className="chest-digit-ghost is-bottom">
              {(index * 2 + 1) % 10}
            </span>
          </span>
        )}
        <span className="chest-digit-shade" />
        <span className="chest-digit-rule" />
      </span>
      <span className="chest-digit-index" aria-hidden="true">
        {revealed ? "LOCK" : spinning ? "···" : `0${index + 1}`}
      </span>
    </button>
  );
}

function RewardVisual({ granted }) {
  if (!granted) return null;
  if (
    granted.kind === "aura" ||
    granted.kind === "shop-aura" ||
    granted.kind === "season-aura"
  ) {
    return (
      <div className="chest-reward-aura-preview">
        <NumberBox
          value="777777"
          tier={granted.kind === "aura" ? "epic" : "rare"}
          aura={granted.auraId}
          auraLayout="contained"
          compact
        />
      </div>
    );
  }
  if (granted.kind === "pet") {
    return (
      <div className="chest-reward-glyph is-pet">
        <CreatureIcon pet={granted.petId} size={56} />
      </div>
    );
  }
  if (granted.kind === "chest") {
    const bonusChest = chestById.get(granted.chestId);
    return (
      <div className="chest-reward-glyph is-chest">
        <ChestArt
          tier={bonusChest?.tier ?? "common"}
          seasonal={Boolean(bonusChest?.seasonal)}
          seasonNumber={bonusChest?.seasonNumber ?? 3}
          size={84}
        />
      </div>
    );
  }
  if (granted.kind === "bpep") {
    return (
      <div className="chest-reward-glyph is-bpep">
        <Ticket size={34} />
      </div>
    );
  }
  if (granted.kind === "boost") {
    return (
      <div className="chest-reward-glyph is-boost">
        <Zap size={34} />
      </div>
    );
  }
  if (granted.kind === "skip") {
    return (
      <div className="chest-reward-glyph is-skip">
        <FastForward size={34} />
      </div>
    );
  }
  if (granted.kind === "ep" && granted.variant === "cache") {
    return (
      <div className="chest-reward-glyph is-cache">
        <Sparkles size={34} />
      </div>
    );
  }
  return (
    <div className="chest-reward-glyph is-ep">
      <Coins size={34} />
    </div>
  );
}

export default function ChestOpening({
  pendingChest,
  onRevealSlot,
  onComplete,
  completing = false,
}) {
  const formatEP = useFormatEP();
  const chest = pendingChest ? chestById.get(pendingChest.chestId) : null;
  const digits = useMemo(
    () =>
      Array.isArray(pendingChest?.digits) &&
      pendingChest.digits.length === CHEST_DIGIT_COUNT
        ? pendingChest.digits
        : numberToChestDigits(pendingChest?.number ?? 0),
    [pendingChest?.digits, pendingChest?.number],
  );
  const revealed = useMemo(
    () =>
      Array.isArray(pendingChest?.revealed) &&
      pendingChest.revealed.length === CHEST_DIGIT_COUNT
        ? pendingChest.revealed
        : Array.from({ length: CHEST_DIGIT_COUNT }, () => false),
    [pendingChest?.revealed],
  );

  const [spinningMap, setSpinningMap] = useState(() => ({}));
  const [flashMap, setFlashMap] = useState(() => ({}));
  const [chestKick, setChestKick] = useState(0);
  const [idleNudge, setIdleNudge] = useState(false);
  const [lastInteraction, setLastInteraction] = useState(() => Date.now());
  // Phases: "dialing" -> "primed" (waits for manual click) -> "charging" -> "rumbling" -> "bursting" -> "rewarded"
  const [phase, setPhase] = useState(() =>
    revealed.every(Boolean) && Boolean(pendingChest?.granted)
      ? "primed"
      : "dialing",
  );
  const timersRef = useRef([]);
  const queuedRef = useRef(new Set());

  const schedule = useCallback((fn, delay) => {
    const id = window.setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    queuedRef.current = new Set();
    const done =
      Array.isArray(pendingChest?.revealed) &&
      pendingChest.revealed.length === CHEST_DIGIT_COUNT &&
      pendingChest.revealed.every(Boolean) &&
      Boolean(pendingChest?.granted);
    setSpinningMap({});
    setFlashMap({});
    setPhase(done ? "primed" : "dialing");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingChest?.id]);

  const revealedCount = revealed.filter(Boolean).length;
  const allRevealed = revealedCount === CHEST_DIGIT_COUNT;
  const anySpinning = Object.keys(spinningMap).length > 0;
  const remainingCount = CHEST_DIGIT_COUNT - revealedCount;
  const nextUnrevealedIndex = revealed.findIndex(
    (flag, idx) => !flag && !spinningMap[idx],
  );

  useEffect(() => {
    if (phase !== "dialing" || anySpinning || nextUnrevealedIndex < 0) {
      setIdleNudge(false);
      return;
    }
    setIdleNudge(false);
    const id = window.setTimeout(() => setIdleNudge(true), IDLE_NUDGE_MS);
    return () => window.clearTimeout(id);
  }, [phase, anySpinning, nextUnrevealedIndex, revealedCount, lastInteraction]);

  // Once all 6 digits are revealed and settled, hold at "primed" until manual unlock click!
  useEffect(() => {
    if (!allRevealed || anySpinning || !pendingChest?.granted) return;
    setPhase((prev) => (prev === "dialing" ? "primed" : prev));
  }, [allRevealed, anySpinning, pendingChest?.granted]);

  const handleManualUnlock = useCallback(() => {
    if (phase !== "primed" || !allRevealed || !pendingChest?.granted) return;
    setChestKick((value) => value + 1);
    const { chargeMs, rumbleMs, burstMs } = chestUnlockTimings(pendingChest, {
      seasonal: Boolean(chest?.seasonal),
      reduced: prefersReducedMotion(),
    });

    setPhase("charging");
    schedule(() => {
      setPhase("rumbling");
      schedule(() => {
        setPhase("bursting");
        schedule(() => {
          setPhase("rewarded");
        }, burstMs);
      }, rumbleMs);
    }, chargeMs);
  }, [allRevealed, chest?.seasonal, pendingChest, phase, schedule]);

  const launchColumn = useCallback(
    (index, durationMs, delayMs = 0) => {
      if (revealed[index] || spinningMap[index] || queuedRef.current.has(index))
        return;
      queuedRef.current.add(index);
      const start = () => {
        setLastInteraction(Date.now());
        setIdleNudge(false);
        if (prefersReducedMotion()) {
          setChestKick((value) => value + 1);
          onRevealSlot?.(index);
          return;
        }
        setSpinningMap((prev) => ({ ...prev, [index]: durationMs }));
        schedule(() => {
          setSpinningMap((prev) => {
            const next = { ...prev };
            delete next[index];
            return next;
          });
          setFlashMap((prev) => ({ ...prev, [index]: true }));
          setChestKick((value) => value + 1);
          onRevealSlot?.(index);
          schedule(() => {
            setFlashMap((prev) => {
              const next = { ...prev };
              delete next[index];
              return next;
            });
          }, 420);
        }, durationMs);
      };
      if (delayMs <= 0) start();
      else schedule(start, delayMs);
    },
    [onRevealSlot, revealed, schedule, spinningMap],
  );

  const handleSpinOne = useCallback(
    (index) => {
      launchColumn(index, SINGLE_SPIN_MS, 0);
    },
    [launchColumn],
  );

  const handleSpinRemaining = useCallback(() => {
    if (phase !== "dialing" || allRevealed) return;
    let step = 0;
    for (let idx = 0; idx < CHEST_DIGIT_COUNT; idx += 1) {
      if (!revealed[idx] && !spinningMap[idx] && !queuedRef.current.has(idx)) {
        launchColumn(idx, SINGLE_SPIN_MS, step * ALL_STAGGER_MS);
        step += 1;
      }
    }
  }, [allRevealed, launchColumn, phase, revealed, spinningMap]);

  if (!pendingChest) return null;

  const rarityVisible =
    phase === "primed" ||
    phase === "charging" ||
    phase === "rumbling" ||
    phase === "bursting" ||
    phase === "rewarded";
  const lidOpen = phase === "bursting" || phase === "rewarded";
  const unlocking =
    phase === "charging" || phase === "rumbling" || phase === "bursting";
  const rewardEmerging =
    (phase === "bursting" || phase === "rewarded") &&
    Boolean(pendingChest.granted);
  const rewardShown = phase === "rewarded" && Boolean(pendingChest.granted);
  const chestTier = chest?.tier ?? "common";
  const activeTier = rarityVisible ? pendingChest.tier : chestTier;
  const tension =
    phase === "charging" || phase === "rumbling"
      ? 1
      : phase === "primed"
        ? 0.9
        : revealedCount / CHEST_DIGIT_COUNT;
  const rewardCopy = pendingChest.granted
    ? describeGrantedReward(pendingChest.granted, formatEP)
    : null;
  const rewardTag =
    pendingChest.granted?.kind === "aura"
      ? "Vault aura"
      : pendingChest.granted?.kind === "season-aura"
        ? `Season ${chest?.seasonNumber ?? 3} aura`
        : pendingChest.granted?.kind === "shop-aura"
          ? "Shop aura"
          : pendingChest.granted?.kind === "pet"
            ? "Companion"
            : pendingChest.granted?.kind === "chest"
              ? "Bonus chest"
              : pendingChest.granted?.kind === "boost"
                ? "Pass boost"
                : pendingChest.granted?.kind === "bpep"
                  ? "Battle Pass XP"
                  : pendingChest.granted?.kind === "skip"
                    ? "Task Skip"
                    : pendingChest.granted?.variant === "cache"
                      ? "Jackpot EP"
                      : "EP payout";

  const isJackpotReward = rewardSuspenseBonusMs(pendingChest.granted) >= 420;

  return (
    <section
      className={[
        "chest-opening",
        `is-chest-${chestTier}`,
        `is-active-${activeTier}`,
        `is-phase-${phase}`,
        chest?.seasonal ? "is-seasonal" : "",
        isJackpotReward ? "is-jackpot-reward" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-testid="chest-opening"
      data-chest-phase={phase}
      style={{ "--vault-tension": tension.toFixed(3) }}
      aria-label={`Opening ${chest?.name ?? "Chest"}`}
    >
      <div className="chest-opening-inner">
        <div
          className="chest-opening-head"
          role="group"
          aria-label="Chest details"
        >
          <div className="chest-opening-title">
            <span className="chest-opening-eyebrow">
              {chest?.seasonal
                ? `Season ${chest.seasonNumber} pass chest · Min. ${tierLabel(chest.minTier)}`
                : pendingChest.price > 0
                  ? `${formatEP(pendingChest.price)} EP · Min. ${tierLabel(chest?.minTier ?? "common")}`
                  : `Free chest · Min. ${tierLabel(chest?.minTier ?? "common")}`}
            </span>
            <h1>{chest?.name ?? "Chest"}</h1>
          </div>
          <div className="chest-opening-counter" aria-live="polite">
            <span className="chest-counter-fraction">
              {revealedCount} / {CHEST_DIGIT_COUNT}
            </span>
            <span className="chest-counter-label">digits</span>
          </div>
        </div>

        <div className="chest-readout" aria-live="polite">
          {phase === "dialing" ? (
            <p className="chest-readout-hint">
              {revealedCount === 0
                ? "Spin each column to form your 6-digit number. Only number and rarity count."
                : `${remainingCount} ${remainingCount === 1 ? "digit" : "digits"} left.`}
            </p>
          ) : (
            <div className={`chest-number-banner is-tier-${pendingChest.tier}`}>
              <span className="chest-number-drawn">
                {formatChestNumber(pendingChest.number)}
              </span>
              <span
                className={`chest-rarity-pill is-tier-${pendingChest.tier}`}
              >
                {tierLabel(pendingChest.tier)}
              </span>
            </div>
          )}
        </div>

        <div className="chest-stage">
          <div
            className={`chest-burst-layer ${lidOpen ? "is-active" : ""} ${unlocking ? "is-charging" : ""}`}
            aria-hidden="true"
          >
            <span className="chest-ambient-halo" />
            <span className="chest-suspense-ring is-inner" />
            <span className="chest-suspense-ring is-outer" />
            {chest?.seasonal && <span className="chest-seasonal-ring" />}
            {chest?.seasonal && <span className="chest-seasonal-sweep" />}
            <span className="chest-shockwave" />
            <span className="chest-shockwave is-outer" />
            <span className="chest-light-fan" />
            <span className="chest-light-core" />
            {lidOpen && (
              <span className="chest-sparks">
                {SPARK_SEEDS.map((spark, idx) => (
                  <i
                    key={idx}
                    style={{
                      left: `${spark.x}%`,
                      width: `${spark.size}px`,
                      height: `${spark.size * 2.2}px`,
                      "--dx": `${spark.dx}px`,
                      "--dy": `${spark.dy}px`,
                      animationDelay: `${spark.delay}s`,
                    }}
                  />
                ))}
              </span>
            )}
          </div>

          <div
            className={[
              "chest-vault",
              chestKick % 2 === 1
                ? "is-kick-a"
                : chestKick > 0
                  ? "is-kick-b"
                  : "",
              phase === "primed" ? "is-primed-interactive" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            data-testid="chest-vault"
            data-revealed={revealedCount}
            role={phase === "primed" ? "button" : undefined}
            tabIndex={phase === "primed" ? 0 : undefined}
            aria-label={
              phase === "primed" ? `Open ${chest?.name ?? "chest"}` : undefined
            }
            onClick={phase === "primed" ? handleManualUnlock : undefined}
            onKeyDown={
              phase === "primed"
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleManualUnlock();
                    }
                  }
                : undefined
            }
          >
            {phase === "primed" && (
              <span className="chest-click-prompt is-large" aria-hidden="true">
                Click chest to open
              </span>
            )}
            <div className="chest-vault-cavity" aria-hidden="true">
              <span className="chest-cavity-depth" />
              <span className="chest-cavity-rays" />
              <span className="chest-cavity-ember-glow" />
              <span className="chest-cavity-motes">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>

            {rewardEmerging && rewardCopy && (
              <div className="chest-reward-well">
                <div
                  className={[
                    "chest-reward-pop",
                    `is-tier-${pendingChest.tier}`,
                    isJackpotReward ? "is-grand" : "",
                    rewardShown ? "is-settled" : "is-emerging",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  data-testid={rewardShown ? "chest-reward-card" : undefined}
                  aria-hidden={!rewardShown ? "true" : undefined}
                >
                  <span className="chest-reward-halo" aria-hidden="true" />
                  <span className="chest-reward-sheen" aria-hidden="true" />
                  <span className="chest-reward-beam" aria-hidden="true" />
                  <div className="chest-reward-tags">
                    <span className="chest-reward-tag">{rewardTag}</span>
                  </div>
                  <RewardVisual granted={pendingChest.granted} />
                  <strong className="chest-reward-label">
                    {rewardCopy.label}
                  </strong>
                  {rewardCopy.detail && (
                    <span className="chest-reward-detail">
                      {rewardCopy.detail}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="chest-vault-lid" aria-hidden="true">
              <div className="chest-lid-grain" />
              <div className="chest-lid-strap is-left" />
              <div className="chest-lid-strap is-right" />
              {chest?.seasonal && (
                <span className="chest-lid-seal">
                  {chest.seasonNumber === 3 ? "III" : `S${chest.seasonNumber}`}
                </span>
              )}
              <div className="chest-lid-rim" />
              <div
                className={`chest-clasp ${lidOpen ? "is-unlocked" : ""} ${phase === "primed" || unlocking ? "is-primed" : ""}`}
              >
                <span className="chest-clasp-plate">
                  <span className="chest-clasp-keyhole" />
                </span>
              </div>
            </div>

            <div className="chest-vault-seam" aria-hidden="true" />

            <div className="chest-vault-body">
              <div className="chest-body-strap is-left" aria-hidden="true" />
              <div className="chest-body-strap is-right" aria-hidden="true" />
              <div className="chest-body-corner is-bl" aria-hidden="true" />
              <div className="chest-body-corner is-br" aria-hidden="true" />

              <div
                className="chest-dial-bezel"
                role="group"
                aria-label="Six digit reels"
              >
                <div className="chest-dial-group">
                  {[0, 1, 2].map((index) => (
                    <DigitColumn
                      key={index}
                      index={index}
                      digit={digits[index]}
                      revealed={revealed[index]}
                      spinning={Boolean(spinningMap[index])}
                      spinMs={spinningMap[index] ?? SINGLE_SPIN_MS}
                      lockedFlash={Boolean(flashMap[index])}
                      nudge={idleNudge && index === nextUnrevealedIndex}
                      highlightTier={rarityVisible ? pendingChest.tier : null}
                      disabled={phase !== "dialing"}
                      onSpin={handleSpinOne}
                    />
                  ))}
                </div>
                <span
                  className={`chest-dial-comma ${allRevealed ? "is-lit" : ""}`}
                  aria-hidden="true"
                >
                  ,
                </span>
                <div className="chest-dial-group">
                  {[3, 4, 5].map((index) => (
                    <DigitColumn
                      key={index}
                      index={index}
                      digit={digits[index]}
                      revealed={revealed[index]}
                      spinning={Boolean(spinningMap[index])}
                      spinMs={spinningMap[index] ?? SINGLE_SPIN_MS}
                      lockedFlash={Boolean(flashMap[index])}
                      nudge={idleNudge && index === nextUnrevealedIndex}
                      highlightTier={rarityVisible ? pendingChest.tier : null}
                      disabled={phase !== "dialing"}
                      onSpin={handleSpinOne}
                    />
                  ))}
                </div>
              </div>

              <div className="chest-vault-plinth" aria-hidden="true">
                <span>
                  {chest?.seasonal
                    ? `SEASON ${chest.seasonNumber}`
                    : tierLabel(chestTier).toUpperCase()}
                </span>
                <span className="chest-plinth-dots">
                  {revealed.map((done, idx) => (
                    <i key={idx} className={done ? "is-done" : ""} />
                  ))}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="chest-opening-foot">
          {rewardShown ? (
            <button
              type="button"
              className="primary-button chest-collect-button"
              data-testid="chest-collect-button"
              disabled={completing}
              onClick={onComplete}
            >
              <Check size={16} aria-hidden="true" />
              {completing ? "Saving…" : "Collect & close"}
            </button>
          ) : phase === "primed" ? (
            <p className="chest-safe-note">Click the chest to open it.</p>
          ) : phase === "dialing" ? (
            <div className="chest-dial-actions">
              <p className="chest-manual-prompt">
                {anySpinning
                  ? "Locking digit…"
                  : idleNudge
                    ? "Click a reel on the chest to continue!"
                    : `Click each reel one by one (${remainingCount} left)`}
              </p>
              <span className="chest-safe-note">
                Progress saves after each digit.
              </span>
            </div>
          ) : (
            <p className="chest-safe-note" aria-live="polite">
              Opening…
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
