import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Check,
  Coins,
  FastForward,
  Sparkles,
  Ticket,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  isChestAudioMuted,
  playChestDigitLock,
  playChestReveal,
  playChestSpin,
  setChestAudioMuted,
} from "../chest-audio.js";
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

const EVALUATION_DELAY_MS = {
  common: 280,
  uncommon: 300,
  rare: 340,
  epic: 390,
  anomaly: 440,
  mythic: 500,
  godly: 580,
};

const OPEN_TO_REWARD_MS = 380;
const SINGLE_SPIN_MS = 640;
const IDLE_NUDGE_MS = 2200;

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

  const alreadyCompleteOnMount = useRef(
    revealed.every(Boolean) && Boolean(pendingChest?.granted),
  );
  const [spinningMap, setSpinningMap] = useState(() => ({}));
  const [flashMap, setFlashMap] = useState(() => ({}));
  const [chestKick, setChestKick] = useState(0);
  const [muted, setMuted] = useState(() => isChestAudioMuted());
  const [idleNudge, setIdleNudge] = useState(false);
  const [lastInteraction, setLastInteraction] = useState(() => Date.now());
  const [phase, setPhase] = useState(() =>
    alreadyCompleteOnMount.current ? "rewarded" : "dialing",
  );
  const timersRef = useRef([]);
  const phaseStartedRef = useRef(alreadyCompleteOnMount.current);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setChestAudioMuted(next);
      return next;
    });
  }, []);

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
    const done =
      Array.isArray(pendingChest?.revealed) &&
      pendingChest.revealed.length === CHEST_DIGIT_COUNT &&
      pendingChest.revealed.every(Boolean) &&
      Boolean(pendingChest?.granted);
    alreadyCompleteOnMount.current = done;
    phaseStartedRef.current = done;
    setSpinningMap({});
    setFlashMap({});
    setPhase(done ? "rewarded" : "dialing");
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

  useEffect(() => {
    if (!allRevealed || !pendingChest?.granted || phaseStartedRef.current)
      return;
    phaseStartedRef.current = true;
    const isSeasonal = Boolean(chest?.seasonal);
    if (prefersReducedMotion()) {
      playChestReveal(pendingChest.tier, isSeasonal, muted);
      setPhase("rewarded");
      return;
    }
    setPhase("evaluating");
    const evalDelay =
      (EVALUATION_DELAY_MS[pendingChest.tier] ?? 320) + (isSeasonal ? 110 : 0);
    schedule(() => {
      playChestReveal(pendingChest.tier, isSeasonal, muted);
      setPhase("opening");
      schedule(
        () => {
          setPhase("rewarded");
        },
        isSeasonal ? OPEN_TO_REWARD_MS + 90 : OPEN_TO_REWARD_MS,
      );
    }, evalDelay);
  }, [
    allRevealed,
    chest?.seasonal,
    muted,
    pendingChest?.granted,
    pendingChest?.tier,
    schedule,
  ]);

  const launchColumn = useCallback(
    (index, durationMs) => {
      if (revealed[index] || spinningMap[index]) return;
      const isSeasonal = Boolean(chest?.seasonal);
      setLastInteraction(Date.now());
      setIdleNudge(false);
      if (prefersReducedMotion()) {
        setChestKick((value) => value + 1);
        playChestDigitLock(revealedCount + 1, isSeasonal, muted);
        onRevealSlot?.(index);
        return;
      }
      playChestSpin(index, isSeasonal, muted);
      setSpinningMap((prev) => ({ ...prev, [index]: durationMs }));
      schedule(() => {
        setSpinningMap((prev) => {
          const next = { ...prev };
          delete next[index];
          return next;
        });
        setFlashMap((prev) => ({ ...prev, [index]: true }));
        setChestKick((value) => value + 1);
        playChestDigitLock(revealedCount + 1, isSeasonal, muted);
        onRevealSlot?.(index);
        schedule(() => {
          setFlashMap((prev) => {
            const next = { ...prev };
            delete next[index];
            return next;
          });
        }, 420);
      }, durationMs);
    },
    [
      chest?.seasonal,
      muted,
      onRevealSlot,
      revealed,
      revealedCount,
      schedule,
      spinningMap,
    ],
  );

  const handleSpinOne = useCallback(
    (index) => {
      launchColumn(index, SINGLE_SPIN_MS);
    },
    [launchColumn],
  );

  if (!pendingChest) return null;

  const rarityVisible = phase === "opening" || phase === "rewarded";
  const lidOpen = phase === "opening" || phase === "rewarded";
  const rewardShown = phase === "rewarded" && Boolean(pendingChest.granted);
  const chestTier = chest?.tier ?? "common";
  const activeTier = rarityVisible ? pendingChest.tier : chestTier;
  const tension = revealedCount / CHEST_DIGIT_COUNT;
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
              : pendingChest.granted?.kind === "skip"
                ? "Task Skip"
                : pendingChest.granted?.kind === "boost"
                  ? "Pass boost"
                  : pendingChest.granted?.kind === "bpep"
                    ? "Battle Pass XP"
                    : pendingChest.granted?.variant === "cache"
                      ? "EP Cache"
                      : "EP payout";

  return (
    <section
      className={[
        "chest-opening",
        `is-chest-${chestTier}`,
        `is-active-${activeTier}`,
        `is-phase-${phase}`,
        chest?.seasonal ? "is-seasonal" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--vault-tension": tension.toFixed(3) }}
      aria-label={`Opening ${chest?.name ?? "Chest"}`}
    >
      <div className="chest-opening-inner">
        <header className="chest-opening-head">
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
          <div className="chest-head-right">
            <button
              type="button"
              className="chest-mute-button"
              aria-label={muted ? "Unmute chest sound" : "Mute chest sound"}
              aria-pressed={muted}
              onClick={toggleMute}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <div className="chest-opening-counter" aria-live="polite">
              <span className="chest-counter-fraction">
                {revealedCount} / {CHEST_DIGIT_COUNT}
              </span>
              <span className="chest-counter-label">digits</span>
            </div>
          </div>
        </header>

        <div className="chest-readout" aria-live="polite">
          {phase === "dialing" ? (
            <p className="chest-readout-hint">
              {revealedCount === 0
                ? "Spin each column to form your number. Only number and rarity count."
                : `${remainingCount} ${remainingCount === 1 ? "digit" : "digits"} left to unlock the chest.`}
            </p>
          ) : phase === "evaluating" ? (
            <div className="chest-number-banner is-checking">
              <span className="chest-number-drawn">
                {formatChestNumber(pendingChest.number)}
              </span>
              <span className="chest-rarity-pill is-pending">
                Checking rarity…
              </span>
            </div>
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
            className={`chest-burst-layer ${lidOpen ? "is-active" : ""}`}
            aria-hidden="true"
          >
            <span className="chest-ambient-halo" />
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

          {rewardShown && rewardCopy && (
            <div
              className={`chest-reward-pop is-tier-${pendingChest.tier}`}
              data-testid="chest-reward-card"
            >
              <span className="chest-reward-sheen" aria-hidden="true" />
              <div className="chest-reward-tags">
                <span className="chest-reward-tag">{rewardTag}</span>
                {pendingChest.pityTriggered && (
                  <span className="chest-pity-badge">
                    {pendingChest.pityTriggered === "aura"
                      ? "Aura pity"
                      : "Special pity"}
                  </span>
                )}
              </div>
              <RewardVisual granted={pendingChest.granted} />
              <strong className="chest-reward-label">{rewardCopy.label}</strong>
              {rewardCopy.detail && (
                <span className="chest-reward-detail">{rewardCopy.detail}</span>
              )}
            </div>
          )}

          <div
            className={`chest-vault ${chestKick % 2 === 1 ? "is-kick-a" : chestKick > 0 ? "is-kick-b" : ""}`}
            data-revealed={revealedCount}
          >
            <div className="chest-vault-cavity" aria-hidden="true" />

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
              <div className={`chest-clasp ${lidOpen ? "is-unlocked" : ""}`}>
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

        <footer className="chest-opening-foot">
          {rewardShown ? (
            <button
              type="button"
              className="primary-button chest-collect-button"
              disabled={completing}
              onClick={onComplete}
            >
              <Check size={16} aria-hidden="true" />
              {completing ? "Saving…" : "Collect & close"}
            </button>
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
                Manual opening · progress saves after each digit.
              </span>
            </div>
          ) : (
            <p className="chest-safe-note">
              {phase === "evaluating"
                ? "Calculating rarity from your drawn number…"
                : "Unlocking chest…"}
            </p>
          )}
        </footer>
      </div>
    </section>
  );
}
