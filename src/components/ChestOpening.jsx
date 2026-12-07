import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Lock, Sparkles } from "lucide-react";
import {
  CHEST_SLOT_COUNT,
  chestById,
  chestHistorySummary,
  chestRewardLabel,
  tierLabel,
} from "../chests.js";
import { useFormatEP, useMotionPreference } from "../use-settings.jsx";
import "../chests.css";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const SPIN_CYCLES_BASE = 2;

function displayNumber(n) {
  return Number(n).toLocaleString("en-US");
}

function splitDigits(number) {
  const safe = Math.max(0, Math.floor(Number(number) || 0));
  const raw = String(safe);
  const padded = raw.length >= 7 ? raw : raw.padStart(6, "0");
  const leadingZeros = padded.length - raw.length;
  return padded.split("").map((char, idx) => ({
    digit: Number(char),
    leading: idx < leadingZeros && padded.length > 1,
  }));
}

function buildReelTape(targetDigit, seed, extraCycles) {
  const start = (((seed * 7 + 3) % 10) + 10) % 10;
  const totalCycles = SPIN_CYCLES_BASE + extraCycles;
  const items = [];
  for (let cycle = 0; cycle < totalCycles; cycle += 1) {
    for (let step = 0; step < 10; step += 1) {
      items.push(DIGITS[(start + step) % 10]);
    }
  }
  const offset = (targetDigit - start + 10) % 10;
  for (let step = 0; step <= offset; step += 1) {
    items.push(DIGITS[(start + step) % 10]);
  }
  return items;
}

function DigitReel({
  targetDigit,
  leading,
  digitIndex,
  slotIndex,
  state,
  reducedMotion,
}) {
  const tape = useMemo(
    () =>
      buildReelTape(
        targetDigit,
        slotIndex * 13 + digitIndex * 5 + targetDigit,
        Math.min(2, Math.floor(digitIndex / 2)),
      ),
    [targetDigit, slotIndex, digitIndex],
  );
  const stopIndex = tape.length - 1;
  const durationMs = 460 + digitIndex * 92;
  const delayMs = digitIndex * 32;

  if (state === "locked") {
    return (
      <span className="chest-digit-window is-locked" aria-hidden="true">
        <span className="chest-digit-idle">?</span>
      </span>
    );
  }

  if (state === "revealed" || reducedMotion) {
    return (
      <span
        className={`chest-digit-window is-settled${leading ? " is-leading" : ""}`}
        aria-hidden="true"
      >
        <span className="chest-digit-final">{targetDigit}</span>
      </span>
    );
  }

  return (
    <span className="chest-digit-window is-spinning" aria-hidden="true">
      <span
        className="chest-digit-strip"
        style={{
          "--reel-stop": stopIndex,
          "--reel-duration": `${durationMs}ms`,
          "--reel-delay": `${delayMs}ms`,
        }}
      >
        {tape.map((value, idx) => (
          <span key={idx} className="chest-digit-cell">
            {value}
          </span>
        ))}
      </span>
    </span>
  );
}

function ChestSlot({
  slot,
  index,
  rolling,
  justLanded,
  reducedMotion,
  onClick,
  formatEP,
}) {
  const settled = slot.revealed && !rolling;
  const state = settled ? "revealed" : rolling ? "rolling" : "locked";
  const tier = settled ? slot.tier : null;
  const reward = settled ? (slot.granted ?? slot.reward) : null;
  const digits = useMemo(() => splitDigits(slot.number), [slot.number]);
  const highTier =
    tier === "epic" ||
    tier === "anomaly" ||
    tier === "mythic" ||
    tier === "godly";

  return (
    <button
      type="button"
      className={`chest-slot${rolling ? " is-rolling" : ""}${settled ? ` is-revealed is-tier-${tier}` : " is-locked"}${justLanded ? " is-bursting" : ""}${highTier ? " is-high-tier" : ""}`}
      data-slot-index={index}
      data-slot-state={state}
      data-slot-tier={tier ?? undefined}
      disabled={slot.revealed || rolling}
      onClick={() => onClick(index)}
      aria-label={
        settled
          ? `Slot ${index + 1}: ${displayNumber(slot.number)}, ${tierLabel(tier)}, ${chestRewardLabel(reward, formatEP)}`
          : rolling
            ? `Slot ${index + 1}: spinning`
            : `Open slot ${index + 1}`
      }
    >
      <span className="chest-slot-chrome" aria-hidden="true" />
      {justLanded && <span className="chest-slot-burst" aria-hidden="true" />}

      <span className="chest-slot-head">
        <span className="chest-slot-index">0{index + 1}</span>
        {settled ? (
          <span className="chest-slot-tier-tag">{tierLabel(tier)}</span>
        ) : rolling ? (
          <span className="chest-slot-tier-tag is-live">Spin</span>
        ) : (
          <span className="chest-slot-lock" aria-hidden="true">
            <Lock size={11} />
          </span>
        )}
      </span>

      <span
        className={`chest-reel-column${digits.length > 6 ? " is-seven" : ""}`}
        aria-hidden="true"
      >
        {digits.map((item, digitIndex) => (
          <DigitReel
            key={digitIndex}
            targetDigit={item.digit}
            leading={item.leading}
            digitIndex={digitIndex}
            slotIndex={index}
            state={state}
            reducedMotion={reducedMotion}
          />
        ))}
      </span>

      <span className="chest-slot-foot">
        {!settled && !rolling && (
          <span className="chest-slot-cta">
            <Sparkles size={11} aria-hidden="true" />
            <span>Spin</span>
          </span>
        )}
        {rolling && <span className="chest-slot-status-live">Spinning…</span>}
        {settled && (
          <>
            <span className="chest-slot-number">
              {displayNumber(slot.number)}
            </span>
            <span className="chest-slot-reward" data-reward-kind={reward?.kind}>
              {chestRewardLabel(reward, formatEP)}
            </span>
          </>
        )}
      </span>
    </button>
  );
}

const SPARKS = [
  { left: "12%", delay: "0s", size: 6 },
  { left: "24%", delay: "0.4s", size: 4 },
  { left: "38%", delay: "0.18s", size: 7 },
  { left: "50%", delay: "0.62s", size: 5 },
  { left: "63%", delay: "0.28s", size: 6 },
  { left: "77%", delay: "0.5s", size: 4 },
  { left: "88%", delay: "0.12s", size: 6 },
];

export default function ChestOpening({
  pendingChest,
  onRevealSlot,
  onComplete,
  completing = false,
}) {
  const formatEP = useFormatEP();
  const reducedMotion = useMotionPreference();
  const chest = chestById.get(pendingChest?.chestId);
  const [rolling, setRolling] = useState({});
  const [landed, setLanded] = useState({});
  const [thump, setThump] = useState(0);
  const timers = useRef(new Map());

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const id of activeTimers.values()) clearTimeout(id);
      activeTimers.clear();
    };
  }, []);

  useEffect(() => {
    setRolling({});
    setLanded({});
    for (const id of timers.current.values()) clearTimeout(id);
    timers.current.clear();
  }, [pendingChest?.id]);

  if (!pendingChest || !chest) return null;

  const slots = pendingChest.slots;
  const hasRolling = Object.keys(rolling).length > 0;
  const settledCount = slots.filter(
    (slot, index) => slot.revealed && !rolling[index],
  ).length;
  const allRevealed = slots.every((slot) => slot.revealed);
  const allSettled = allRevealed && !hasRolling;
  const progress = settledCount / CHEST_SLOT_COUNT;
  const remaining = CHEST_SLOT_COUNT - settledCount;
  const summary = allSettled ? chestHistorySummary(slots) : null;

  function triggerSlot(index) {
    const slot = slots[index];
    if (!slot || slot.revealed || rolling[index]) return;
    if (reducedMotion) {
      onRevealSlot?.(index);
      return;
    }
    const digitCount = splitDigits(slot.number).length;
    const duration = 460 + (digitCount - 1) * 92 + (digitCount - 1) * 32 + 120;
    setRolling((prev) => ({ ...prev, [index]: true }));
    onRevealSlot?.(index);
    const id = setTimeout(() => {
      timers.current.delete(`spin-${index}`);
      setRolling((prev) => {
        if (!prev[index]) return prev;
        const next = { ...prev };
        delete next[index];
        return next;
      });
      setLanded((prev) => ({ ...prev, [index]: true }));
      setThump((value) => value + 1);
      const burstId = setTimeout(() => {
        timers.current.delete(`burst-${index}`);
        setLanded((prev) => {
          if (!prev[index]) return prev;
          const next = { ...prev };
          delete next[index];
          return next;
        });
      }, 650);
      timers.current.set(`burst-${index}`, burstId);
    }, duration);
    timers.current.set(`spin-${index}`, id);
  }

  return (
    <section
      className={`chest-stage chest-stage-${chest.tier}${allSettled ? " is-complete" : ""}${hasRolling ? " is-active" : ""}`}
      data-chest-id={chest.id}
      data-chest-progress={settledCount}
      style={{
        "--chest-accent": chest.accent,
        "--chest-glow": chest.glow,
        "--chest-a": chest.surfaceA,
        "--chest-b": chest.surfaceB,
        "--open-progress": progress,
      }}
      aria-label={`Opening ${chest.name}`}
    >
      <div className="chest-stage-backdrop" aria-hidden="true">
        <div className="chest-stage-glow" />
        <div className="chest-stage-grid" />
        <div className="chest-stage-vignette" />
      </div>

      <div className="chest-stage-inner">
        <header className="chest-stage-header">
          <span className="chest-stage-kicker">
            {tierLabel(chest.tier)} Vault
          </span>
          <h1 className="chest-stage-title">{chest.name}</h1>
          <p className="chest-stage-subtitle">
            {allSettled
              ? "All six vault reels are unlocked. Every reward is already credited to your save."
              : remaining === CHEST_SLOT_COUNT
                ? "Click each vertical slot on the chest to spin its digits."
                : `${remaining} vertical ${remaining === 1 ? "slot" : "slots"} left on the chest.`}
          </p>
          <div className="chest-stage-pips" aria-hidden="true">
            {slots.map((slot, idx) => {
              const isDone = slot.revealed && !rolling[idx];
              const isSpin = Boolean(rolling[idx]);
              return (
                <span
                  key={idx}
                  className={`chest-pip${isDone ? ` is-done is-tier-${slot.tier}` : ""}${isSpin ? " is-spinning" : ""}`}
                />
              );
            })}
            <span className="chest-stage-counter">
              {settledCount} / {CHEST_SLOT_COUNT}
            </span>
          </div>
        </header>

        <div
          className={`chest-vault-wrap${hasRolling ? " is-shaking" : ""}${allSettled ? " is-open" : ""}`}
          data-thump={thump % 2}
        >
          <div className="chest-vault-sparks" aria-hidden="true">
            {(hasRolling || settledCount > 0) &&
              SPARKS.map((spark, index) => (
                <i
                  key={index}
                  className="chest-spark"
                  style={{
                    left: spark.left,
                    animationDelay: spark.delay,
                    width: `${spark.size}px`,
                    height: `${spark.size}px`,
                  }}
                />
              ))}
          </div>

          <div className="chest-vault-machine">
            <div className="chest-vault-lid chest-art-lid" aria-hidden="true">
              <div className="chest-lid-dome">
                <span className="chest-lid-strap is-left" />
                <span className="chest-lid-strap is-center" />
                <span className="chest-lid-strap is-right" />
                <span className="chest-lid-shine" />
                <span className="chest-lid-crest">
                  <span className="chest-lid-gem" />
                </span>
              </div>
              <div className="chest-lid-rim">
                <span className="chest-rivet" />
                <span className="chest-rivet" />
                <span className="chest-rivet" />
                <span className="chest-rivet" />
              </div>
            </div>

            <div className="chest-vault-seam" aria-hidden="true">
              <div className="chest-vault-spill" />
              <div className="chest-vault-clasp">
                <span className="chest-clasp-keyhole" />
              </div>
            </div>

            <div className="chest-vault-body">
              <span className="chest-body-strap is-left" aria-hidden="true" />
              <span className="chest-body-strap is-right" aria-hidden="true" />
              <span className="chest-corner is-tl" aria-hidden="true" />
              <span className="chest-corner is-tr" aria-hidden="true" />
              <span className="chest-corner is-bl" aria-hidden="true" />
              <span className="chest-corner is-br" aria-hidden="true" />

              <div
                className="chest-reel-bay"
                role="group"
                aria-label="Chest slot reels"
              >
                {slots.map((slot, index) => (
                  <ChestSlot
                    key={slot.index}
                    slot={slot}
                    index={index}
                    rolling={Boolean(rolling[index])}
                    justLanded={Boolean(landed[index])}
                    reducedMotion={reducedMotion}
                    onClick={triggerSlot}
                    formatEP={formatEP}
                  />
                ))}
              </div>

              <div className="chest-body-base" aria-hidden="true">
                <span className="chest-foot is-left" />
                <span className="chest-base-plate">
                  {tierLabel(chest.tier).toUpperCase()} SERIES ·{" "}
                  {CHEST_SLOT_COUNT} REELS
                </span>
                <span className="chest-foot is-right" />
              </div>
            </div>
          </div>

          <div className="chest-vault-shadow" aria-hidden="true" />
        </div>

        <footer className="chest-stage-footer">
          {allSettled && summary ? (
            <div className="chest-summary-bar" role="status" aria-live="polite">
              <div className="chest-summary-pills">
                {summary.totalEP > 0 && (
                  <span className="chest-summary-pill">
                    +{formatEP(summary.totalEP)} EP
                  </span>
                )}
                {summary.totalBPEP > 0 && (
                  <span className="chest-summary-pill">
                    +{summary.totalBPEP.toLocaleString("en-US")} BPEP
                  </span>
                )}
                {summary.boosts > 0 && (
                  <span className="chest-summary-pill">
                    +{summary.boosts}{" "}
                    {summary.boosts === 1 ? "boost" : "boosts"}
                  </span>
                )}
                {summary.skips > 0 && (
                  <span className="chest-summary-pill">
                    +{summary.skips}{" "}
                    {summary.skips === 1 ? "Task Skip" : "Task Skips"}
                  </span>
                )}
                {summary.bonusChests.map((name, i) => (
                  <span
                    key={`c-${i}`}
                    className="chest-summary-pill is-highlight"
                  >
                    Bonus: {name}
                  </span>
                ))}
                {summary.pets.map((name, i) => (
                  <span
                    key={`p-${i}`}
                    className="chest-summary-pill is-highlight"
                  >
                    {name}
                  </span>
                ))}
                {summary.cosmetics.map((name, i) => (
                  <span
                    key={`a-${i}`}
                    className="chest-summary-pill is-highlight"
                  >
                    {name}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="primary-button chest-collect-button"
                disabled={completing}
                onClick={() => onComplete?.()}
              >
                <Check size={16} aria-hidden="true" />
                {completing ? "Saving…" : "Collect & close"}
              </button>
            </div>
          ) : (
            <p className="chest-stage-footnote">
              Numbers and rarity tiers only — badges, skills and companions do
              not apply to chests. Progress is saved automatically if you
              reload.
            </p>
          )}
        </footer>
      </div>
    </section>
  );
}
