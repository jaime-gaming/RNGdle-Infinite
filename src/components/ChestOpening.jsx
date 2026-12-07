import React, { useEffect, useRef, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import {
  CHEST_SLOT_COUNT,
  chestById,
  chestHistorySummary,
  chestRewardLabel,
  tierLabel,
} from "../chests.js";
import { useFormatEP, useMotionPreference } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import "../chests.css";

function displayNumber(n) {
  return Number(n).toLocaleString("en-US");
}

function scrambleNumber(seed) {
  return Math.floor(
    (Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) * 1_000_000,
  );
}

function ChestSlot({ slot, index, rolling, scramble, onClick, formatEP }) {
  const settled = slot.revealed && !rolling;
  const tier = settled ? slot.tier : null;
  const reward = settled ? (slot.granted ?? slot.reward) : null;

  return (
    <button
      type="button"
      className={`chest-slot${rolling ? " is-rolling" : ""}${settled ? ` is-revealed is-tier-${tier}` : " is-locked"}`}
      data-slot-index={index}
      data-slot-state={settled ? "revealed" : rolling ? "rolling" : "locked"}
      data-slot-tier={tier ?? undefined}
      disabled={slot.revealed || rolling}
      onClick={() => onClick(index)}
      aria-label={
        settled
          ? `Slot ${index + 1}: ${displayNumber(slot.number)}, ${tierLabel(tier)}, ${chestRewardLabel(reward, formatEP)}`
          : rolling
            ? `Slot ${index + 1}: rolling`
            : `Open slot ${index + 1}`
      }
    >
      <span className="chest-slot-index">Slot {index + 1}</span>
      {!settled && !rolling && (
        <span className="chest-slot-prompt">
          <span className="chest-slot-glyph" aria-hidden="true">
            <Sparkles size={16} />
          </span>
          <span className="chest-slot-cta">Click to roll</span>
        </span>
      )}
      {rolling && (
        <span className="chest-slot-rolling">
          <span className="chest-slot-number">{displayNumber(scramble)}</span>
          <span className="chest-slot-tier-tag">Rolling…</span>
        </span>
      )}
      {settled && (
        <span className="chest-slot-result">
          <span className="chest-slot-tier-tag">{tierLabel(tier)}</span>
          <span className="chest-slot-number">
            {displayNumber(slot.number)}
          </span>
          <span className="chest-slot-reward" data-reward-kind={reward?.kind}>
            {chestRewardLabel(reward, formatEP)}
          </span>
        </span>
      )}
    </button>
  );
}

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
  const [tick, setTick] = useState(0);
  const timers = useRef(new Map());

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const id of activeTimers.values()) clearTimeout(id);
      activeTimers.clear();
    };
  }, []);

  const hasRolling = Object.keys(rolling).length > 0;
  useEffect(() => {
    if (!hasRolling) return undefined;
    const id = setInterval(() => setTick((value) => value + 1), 42);
    return () => clearInterval(id);
  }, [hasRolling]);

  useEffect(() => {
    setRolling({});
    for (const id of timers.current.values()) clearTimeout(id);
    timers.current.clear();
  }, [pendingChest?.id]);

  if (!pendingChest || !chest) return null;

  const slots = pendingChest.slots;
  const settledCount = slots.filter(
    (slot, index) => slot.revealed && !rolling[index],
  ).length;
  const allRevealed = slots.every((slot) => slot.revealed) && !hasRolling;
  const summary = allRevealed ? chestHistorySummary(slots) : null;

  const handleSlotClick = (index) => {
    const target = slots[index];
    if (!target || target.revealed || rolling[index]) return;
    if (!reducedMotion) {
      setRolling((prev) => ({ ...prev, [index]: true }));
      const timer = setTimeout(() => {
        timers.current.delete(index);
        setRolling((prev) => {
          const next = { ...prev };
          delete next[index];
          return next;
        });
      }, 360);
      timers.current.set(index, timer);
    }
    onRevealSlot(index);
  };

  const leftSlots = slots.slice(0, 3);
  const rightSlots = slots.slice(3, 6);

  return (
    <section
      className={`chest-stage chest-stage-${chest.tier}${allRevealed ? " is-complete" : ""}`}
      data-chest-tier={chest.tier}
      data-chest-id={chest.id}
      aria-label={`${chest.name} opening`}
    >
      <div className="chest-stage-backdrop" aria-hidden="true">
        <div className="chest-stage-glow" />
        <div className="chest-stage-grid" />
        <div className="chest-stage-vignette" />
      </div>

      <div className="chest-stage-inner">
        <div className="chest-stage-top">
          <span className={`chest-tier-pill is-tier-${chest.tier}`}>
            {chest.minTier === "godly"
              ? "GODLY guaranteed"
              : `${tierLabel(chest.minTier)}+ guaranteed`}
          </span>
          <h1 className="chest-stage-title">{chest.name}</h1>
          <p className="chest-stage-counter" aria-live="polite">
            <strong>{settledCount}</strong> / {CHEST_SLOT_COUNT} slots opened
          </p>
        </div>

        <div className="chest-vault-layout">
          <div className="chest-slot-column chest-slot-column-left">
            {leftSlots.map((slot, offset) => (
              <ChestSlot
                key={offset}
                slot={slot}
                index={offset}
                rolling={Boolean(rolling[offset])}
                scramble={scrambleNumber(tick * 7 + offset + 1)}
                onClick={handleSlotClick}
                formatEP={formatEP}
              />
            ))}
          </div>

          <div className="chest-centerpiece">
            <div
              className={`chest-pedestal${hasRolling ? " is-shaking" : ""}${allRevealed ? " is-open" : ""}`}
            >
              <ChestArt
                tier={chest.tier}
                progress={settledCount / CHEST_SLOT_COUNT}
                size={210}
                label={`${chest.name}, ${settledCount} of ${CHEST_SLOT_COUNT} slots opened`}
              />
            </div>
            <p className="chest-stage-hint">
              {allRevealed
                ? "All six slots revealed."
                : "Click each slot individually to roll its number and reward."}
            </p>
          </div>

          <div className="chest-slot-column chest-slot-column-right">
            {rightSlots.map((slot, offset) => {
              const index = offset + 3;
              return (
                <ChestSlot
                  key={index}
                  slot={slot}
                  index={index}
                  rolling={Boolean(rolling[index])}
                  scramble={scrambleNumber(tick * 11 + index + 3)}
                  onClick={handleSlotClick}
                  formatEP={formatEP}
                />
              );
            })}
          </div>
        </div>

        <div className="chest-stage-bottom">
          {allRevealed && summary ? (
            <div className="chest-summary-bar" role="status">
              <div className="chest-summary-totals">
                {summary.totalEP > 0 && (
                  <span className="chest-summary-chip is-ep">
                    +{formatEP(summary.totalEP)} EP
                  </span>
                )}
                {summary.totalBPEP > 0 && (
                  <span className="chest-summary-chip is-bpep">
                    +{summary.totalBPEP.toLocaleString("en-US")} BPEP
                  </span>
                )}
                {summary.boosts > 0 && (
                  <span className="chest-summary-chip is-boost">
                    +{summary.boosts} boost{" "}
                    {summary.boosts === 1 ? "charge" : "charges"}
                  </span>
                )}
                {summary.pets.map((name) => (
                  <span
                    key={`pet-${name}`}
                    className="chest-summary-chip is-pet"
                  >
                    Companion · {name}
                  </span>
                ))}
                {summary.cosmetics.map((name) => (
                  <span
                    key={`aura-${name}`}
                    className="chest-summary-chip is-aura"
                  >
                    Aura · {name}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="chest-collect-button"
                disabled={completing}
                onClick={onComplete}
              >
                <Check size={17} />
                Collect &amp; return
              </button>
            </div>
          ) : (
            <p className="chest-rules-note">
              Numbers and rarity only — badges, skills, and companions do not
              apply to chests. Your progress saves after every slot.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
