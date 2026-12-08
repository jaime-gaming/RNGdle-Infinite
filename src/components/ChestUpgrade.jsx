import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Sparkles, Volume2, VolumeX } from "lucide-react";
import { CHEST_UPGRADE_CLICKS, chestById, tierLabel } from "../chests.js";
import {
  isChestAudioMuted,
  playUpgradeFinish,
  playUpgradeTap,
  setChestAudioMuted,
} from "../chest-audio.js";
import ChestArt from "./ChestArt.jsx";
import "../chests.css";

const IDLE_PROMPT_MS = 1800;

const BURST_SPARKS = [
  { x: 18, dx: -52, dy: -94, delay: 0.0, size: 5 },
  { x: 28, dx: -34, dy: -138, delay: 0.03, size: 6 },
  { x: 38, dx: -18, dy: -162, delay: 0.02, size: 4 },
  { x: 48, dx: -4, dy: -178, delay: 0.05, size: 6 },
  { x: 54, dx: 8, dy: -174, delay: 0.01, size: 5 },
  { x: 64, dx: 22, dy: -156, delay: 0.04, size: 6 },
  { x: 74, dx: 38, dy: -132, delay: 0.02, size: 4 },
  { x: 84, dx: 54, dy: -92, delay: 0.05, size: 5 },
];

export default function ChestUpgrade({
  pendingUpgrade,
  onTap,
  onBank,
  onOpenNow,
  busy = false,
}) {
  const [muted, setMuted] = useState(() => isChestAudioMuted());
  const [kick, setKick] = useState(0);
  const [upgradeBanner, setUpgradeBanner] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [lastInteraction, setLastInteraction] = useState(() => Date.now());
  const bannerTimerRef = useRef(null);

  const clicks = Math.max(
    0,
    Math.min(CHEST_UPGRADE_CLICKS, pendingUpgrade?.clicks ?? 0),
  );
  const steps = Array.isArray(pendingUpgrade?.steps)
    ? pendingUpgrade.steps
    : ["common", "common", "common", "common"];
  const done = clicks >= CHEST_UPGRADE_CLICKS;
  const currentTier = clicks === 0 ? "common" : (steps[clicks - 1] ?? "common");
  const seasonNumber = pendingUpgrade?.seasonId === "season-3" ? 3 : 3;
  const finalChest = pendingUpgrade
    ? chestById.get(pendingUpgrade.finalChestId)
    : null;
  const remaining = CHEST_UPGRADE_CLICKS - clicks;

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (done) {
      setShowPrompt(false);
      return;
    }
    setShowPrompt(false);
    const id = window.setTimeout(() => setShowPrompt(true), IDLE_PROMPT_MS);
    return () => window.clearTimeout(id);
  }, [clicks, done, lastInteraction]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setChestAudioMuted(next);
      return next;
    });
  }, []);

  const handleTap = useCallback(() => {
    if (done || busy || !pendingUpgrade) return;
    const prevTier = clicks === 0 ? "common" : (steps[clicks - 1] ?? "common");
    const nextTier = steps[clicks] ?? prevTier;
    const upgraded = nextTier !== prevTier;
    const nextClicks = clicks + 1;
    setLastInteraction(Date.now());
    setShowPrompt(false);
    setKick((value) => value + 1);
    playUpgradeTap(nextClicks, upgraded ? nextTier : null, muted);
    if (upgraded) {
      setUpgradeBanner(nextTier);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(
        () => setUpgradeBanner(null),
        950,
      );
    }
    if (nextClicks >= CHEST_UPGRADE_CLICKS) {
      window.setTimeout(() => playUpgradeFinish(nextTier, muted), 160);
    }
    onTap?.();
  }, [busy, clicks, done, muted, onTap, pendingUpgrade, steps]);

  if (!pendingUpgrade) return null;

  const didUpgrade = pendingUpgrade.finalTier !== "common";

  return (
    <section
      className={[
        "chest-opening",
        "chest-upgrade-stage",
        "is-seasonal",
        `is-chest-${currentTier}`,
        `is-active-${currentTier}`,
        done ? "is-phase-rewarded" : "is-phase-dialing",
        upgradeBanner ? "is-upgraded-flash" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--vault-tension": (clicks / CHEST_UPGRADE_CLICKS).toFixed(3) }}
      aria-label="Season 3 Chest upgrade"
    >
      <div className="chest-opening-inner">
        <header className="chest-opening-head">
          <div className="chest-opening-title">
            <span className="chest-opening-eyebrow">
              {pendingUpgrade.level != null && pendingUpgrade.track
                ? `Season ${seasonNumber} · Level ${pendingUpgrade.level} ${pendingUpgrade.track} reward`
                : `Season ${seasonNumber} pass chest`}
            </span>
            <h1>
              {done
                ? (finalChest?.name ?? "Season 3 Chest")
                : `Season ${seasonNumber} Chest`}
            </h1>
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
                {clicks} / {CHEST_UPGRADE_CLICKS}
              </span>
              <span className="chest-counter-label">clicks</span>
            </div>
          </div>
        </header>

        <div className="chest-readout" aria-live="polite">
          {done ? (
            <div
              className={`chest-number-banner is-tier-${pendingUpgrade.finalTier}`}
            >
              <span className="chest-number-drawn">
                {didUpgrade ? "Rarity Upgraded!" : "Ready to Open"}
              </span>
              <span
                className={`chest-rarity-pill is-tier-${pendingUpgrade.finalTier}`}
              >
                {tierLabel(pendingUpgrade.finalTier)}
              </span>
            </div>
          ) : upgradeBanner ? (
            <div
              className={`chest-number-banner is-tier-${upgradeBanner} is-upgrade-pop`}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span className="chest-number-drawn">
                Upgraded to {tierLabel(upgradeBanner)}!
              </span>
            </div>
          ) : (
            <p className="chest-readout-hint">
              Click the chest {remaining}{" "}
              {remaining === 1 ? "more time" : "times"} — only the chest&apos;s
              rarity can upgrade (Common &rarr; Rare &rarr; Epic).
            </p>
          )}
        </div>

        <div className="chest-stage chest-upgrade-center">
          <div
            className={`chest-burst-layer ${done || upgradeBanner ? "is-active" : ""}`}
            aria-hidden="true"
          >
            <span className="chest-ambient-halo" />
            <span className="chest-seasonal-ring" />
            <span className="chest-shockwave" />
            <span className="chest-shockwave is-outer" />
            {(done || upgradeBanner) && (
              <span
                className="chest-sparks"
                key={`${clicks}-${upgradeBanner ?? "end"}`}
              >
                {BURST_SPARKS.map((spark, idx) => (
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

          <button
            type="button"
            className={[
              "chest-upgrade-target",
              `is-tier-${currentTier}`,
              kick % 2 === 1 ? "is-kick-a" : kick > 0 ? "is-kick-b" : "",
              done ? "is-done" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={done || busy}
            onClick={handleTap}
            aria-label={
              done
                ? `${finalChest?.name ?? "Season 3 Chest"} (${tierLabel(currentTier)})`
                : `Click Season ${seasonNumber} Chest (${clicks} of ${CHEST_UPGRADE_CLICKS})`
            }
            data-testid="chest-upgrade-button"
          >
            {showPrompt && !done && (
              <span className="chest-click-prompt is-large" aria-hidden="true">
                Click!
              </span>
            )}
            <span className="chest-upgrade-badge-tier">
              {tierLabel(currentTier)}
            </span>
            <span className="chest-upgrade-art-wrap">
              <ChestArt
                tier={currentTier}
                seasonal
                seasonNumber={seasonNumber}
                size={220}
              />
            </span>
            <span className="chest-upgrade-pips" aria-hidden="true">
              {Array.from({ length: CHEST_UPGRADE_CLICKS }, (_, idx) => {
                const hit = idx < clicks;
                const stepTier = hit ? steps[idx] : "common";
                return (
                  <i
                    key={idx}
                    className={`${hit ? "is-hit" : ""} is-pip-${stepTier}`}
                  />
                );
              })}
            </span>
          </button>
        </div>

        <footer className="chest-opening-foot">
          {done ? (
            <div className="chest-upgrade-actions">
              <button
                type="button"
                className="primary-button chest-collect-button"
                disabled={busy}
                onClick={onOpenNow}
              >
                <Sparkles size={16} aria-hidden="true" />
                {busy ? "Opening…" : "Open now"}
              </button>
              <button
                type="button"
                className="secondary-button chest-bank-button"
                disabled={busy}
                onClick={onBank}
              >
                <Check size={16} aria-hidden="true" />
                Save to bank
              </button>
            </div>
          ) : (
            <p className="chest-safe-note">
              Rarity result is locked on claim · click {remaining}{" "}
              {remaining === 1 ? "more time" : "more times"} to reveal.
            </p>
          )}
        </footer>
      </div>
    </section>
  );
}
