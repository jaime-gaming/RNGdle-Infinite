import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import {
  CHEST_UPGRADE_CLICKS,
  chestById,
  seasonalChestIdForTier,
  tierLabel,
} from "../chests.js";
import "../chests.css";

const IDLE_PROMPT_MS = 2200;

const BURST_SPARKS = [
  { x: 18, dx: -56, dy: -98, delay: 0.0, size: 5 },
  { x: 28, dx: -36, dy: -142, delay: 0.02, size: 6 },
  { x: 38, dx: -20, dy: -168, delay: 0.01, size: 4 },
  { x: 48, dx: -5, dy: -186, delay: 0.04, size: 6 },
  { x: 54, dx: 9, dy: -182, delay: 0.01, size: 5 },
  { x: 64, dx: 24, dy: -162, delay: 0.03, size: 6 },
  { x: 74, dx: 40, dy: -136, delay: 0.02, size: 4 },
  { x: 84, dx: 58, dy: -96, delay: 0.04, size: 5 },
];

const STRIKE_SPARKS = [
  { dx: -44, dy: -46, size: 4 },
  { dx: -26, dy: -64, size: 5 },
  { dx: -8, dy: -74, size: 4 },
  { dx: 12, dy: -70, size: 5 },
  { dx: 30, dy: -58, size: 4 },
  { dx: 46, dy: -40, size: 4 },
];

function seasonNumberFromId(seasonId) {
  const match = /^season-(\d+)$/i.exec(String(seasonId ?? ""));
  return match ? Number(match[1]) : 3;
}

export default function ChestUpgrade({
  pendingUpgrade,
  onTap,
  onBank,
  onOpenNow,
  busy = false,
}) {
  const [kick, setKick] = useState(0);
  const [upgradeBanner, setUpgradeBanner] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [lastInteraction, setLastInteraction] = useState(() => Date.now());
  const bannerTimerRef = useRef(null);

  const clicks = Math.max(
    0,
    Math.min(CHEST_UPGRADE_CLICKS, pendingUpgrade?.clicks ?? 0),
  );
  const rawSteps = Array.isArray(pendingUpgrade?.steps)
    ? pendingUpgrade.steps
    : ["common", "common", "common", "common"];
  const normalizedSteps = rawSteps.map((step, idx) => {
    const afterTier =
      typeof step === "string" ? step : (step?.afterTier ?? "common");
    const prevStep = idx === 0 ? "common" : rawSteps[idx - 1];
    const beforeTier =
      typeof step === "object" && step?.beforeTier
        ? step.beforeTier
        : typeof prevStep === "string"
          ? prevStep
          : (prevStep?.afterTier ?? "common");
    return {
      beforeTier,
      afterTier,
      upgraded: afterTier !== beforeTier,
    };
  });

  const done = clicks >= CHEST_UPGRADE_CLICKS;
  const currentTier =
    clicks === 0
      ? "common"
      : (normalizedSteps[clicks - 1]?.afterTier ?? "common");
  const seasonNumber = seasonNumberFromId(pendingUpgrade?.seasonId);
  const currentChest = chestById.get(
    seasonalChestIdForTier(pendingUpgrade?.seasonId ?? "season-3", currentTier),
  );
  const finalChest = pendingUpgrade
    ? chestById.get(pendingUpgrade.finalChestId)
    : null;
  const displayChest = done ? (finalChest ?? currentChest) : currentChest;
  const remaining = CHEST_UPGRADE_CLICKS - clicks;

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (clicks === 0) {
      setUpgradeBanner(null);
    }
  }, [pendingUpgrade?.id, clicks]);

  useEffect(() => {
    if (done) {
      setShowPrompt(false);
      return;
    }
    setShowPrompt(false);
    const id = window.setTimeout(() => setShowPrompt(true), IDLE_PROMPT_MS);
    return () => window.clearTimeout(id);
  }, [clicks, done, lastInteraction]);

  const handleTap = useCallback(() => {
    if (done || busy || !pendingUpgrade) return;
    const step = normalizedSteps[clicks] ?? {
      beforeTier: currentTier,
      afterTier: currentTier,
      upgraded: false,
    };
    setLastInteraction(Date.now());
    setShowPrompt(false);
    setKick((value) => value + 1);
    if (step.upgraded) {
      setUpgradeBanner(step.afterTier);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(
        () => setUpgradeBanner(null),
        980,
      );
    }
    onTap?.();
  }, [busy, clicks, currentTier, done, normalizedSteps, onTap, pendingUpgrade]);

  if (!pendingUpgrade) return null;

  const didUpgrade = pendingUpgrade.finalTier !== "common";
  const sealLabel = seasonNumber === 3 ? "III" : `S${seasonNumber}`;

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
      data-testid="chest-upgrade"
      style={{ "--vault-tension": (clicks / CHEST_UPGRADE_CLICKS).toFixed(3) }}
      aria-label={`Season ${seasonNumber} Chest upgrade`}
    >
      <div className="chest-opening-inner">
        <div
          className="chest-opening-head"
          role="group"
          aria-label="Upgrade details"
        >
          <div className="chest-opening-title">
            <span className="chest-opening-eyebrow">
              {pendingUpgrade.level != null && pendingUpgrade.track
                ? `Season ${seasonNumber} · Level ${pendingUpgrade.level} ${pendingUpgrade.track} reward`
                : `Season ${seasonNumber} · Pass chest`}
            </span>
            <h1>{displayChest?.name ?? `Season ${seasonNumber} Chest`}</h1>
          </div>
          <div className="chest-opening-counter" aria-live="polite">
            <span className="chest-counter-fraction">
              {clicks} / {CHEST_UPGRADE_CLICKS}
            </span>
            <span className="chest-counter-label">strikes</span>
          </div>
        </div>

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
            <div className={`chest-number-banner is-tier-${currentTier}`}>
              <span className={`chest-rarity-pill is-tier-${currentTier}`}>
                {tierLabel(currentTier)}
              </span>
            </div>
          )}
        </div>

        <div className="chest-stage chest-upgrade-center">
          <div
            className={`chest-burst-layer ${done || upgradeBanner ? "is-active" : ""}`}
            aria-hidden="true"
          >
            <span className="chest-ambient-halo" />
            <span className="chest-seasonal-ring" />
            <span className="chest-seasonal-sweep" />
            <span className="chest-shockwave" />
            <span className="chest-shockwave is-outer" />
            <span className="chest-light-fan" />
            <span className="chest-light-core" />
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
              "chest-vault",
              "chest-upgrade-vault",
              `is-tier-${currentTier}`,
              kick % 2 === 1 ? "is-kick-a" : kick > 0 ? "is-kick-b" : "",
              showPrompt && !done ? "is-nudge" : "",
              done ? "is-done" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={done || busy}
            onClick={handleTap}
            aria-label={
              done
                ? `${finalChest?.name ?? `Season ${seasonNumber} Chest`} (${tierLabel(currentTier)})`
                : `Strike Season ${seasonNumber} Chest (${clicks} of ${CHEST_UPGRADE_CLICKS})`
            }
            data-testid="chest-upgrade-button"
          >
            {showPrompt && !done && (
              <span className="chest-click-prompt is-large" aria-hidden="true">
                Strike!
              </span>
            )}

            {kick > 0 && !done && (
              <span
                className="chest-strike-impact"
                key={`hit-${kick}`}
                aria-hidden="true"
              >
                <span className="chest-strike-ring" />
                <span className="chest-strike-sparks">
                  {STRIKE_SPARKS.map((sp, i) => (
                    <i
                      key={i}
                      style={{
                        "--dx": `${sp.dx}px`,
                        "--dy": `${sp.dy}px`,
                        width: `${sp.size}px`,
                        height: `${sp.size * 2}px`,
                      }}
                    />
                  ))}
                </span>
              </span>
            )}

            <span className="chest-vault-cavity" aria-hidden="true" />

            <span className="chest-vault-lid" aria-hidden="true">
              <span className="chest-lid-grain" />
              <span className="chest-lid-strap is-left" />
              <span className="chest-lid-strap is-right" />
              <span className="chest-lid-seal">{sealLabel}</span>
              <span className="chest-lid-rim" />
              <span className={`chest-clasp ${done ? "is-unlocked" : ""}`}>
                <span className="chest-clasp-plate">
                  <span className="chest-clasp-keyhole" />
                </span>
              </span>
            </span>

            <span className="chest-vault-seam" aria-hidden="true" />

            <span className="chest-vault-body" aria-hidden="true">
              <span className="chest-body-strap is-left" />
              <span className="chest-body-strap is-right" />
              <span className="chest-body-corner is-bl" />
              <span className="chest-body-corner is-br" />
              <span className="chest-upgrade-anvil-plate">
                <span className="chest-upgrade-anvil-groove" />
                <span className="chest-upgrade-anvil-crest">
                  SEASON {seasonNumber}
                </span>
              </span>
            </span>
          </button>

          <div
            className="chest-upgrade-dots"
            data-testid="chest-upgrade-dots"
            role="group"
            aria-label={`${clicks} of ${CHEST_UPGRADE_CLICKS} strikes used`}
          >
            {normalizedSteps.map((step, idx) => {
              const hit = idx < clicks;
              const nextUp = idx === clicks && !done;
              return (
                <span
                  key={idx}
                  className={[
                    "chest-upgrade-dot",
                    hit ? "is-hit" : "",
                    hit && step.upgraded
                      ? `is-upgraded is-tier-${step.afterTier}`
                      : "",
                    nextUp ? "is-next" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  data-testid="chest-upgrade-dot"
                />
              );
            })}
          </div>
        </div>

        <footer className="chest-opening-foot">
          {done ? (
            <div className="chest-upgrade-actions">
              <button
                type="button"
                className="primary-button chest-collect-button"
                data-testid="chest-upgrade-open"
                disabled={busy}
                onClick={onOpenNow}
              >
                <Sparkles size={16} aria-hidden="true" />
                {busy ? "Opening…" : "Open now"}
              </button>
              <button
                type="button"
                className="secondary-button chest-bank-button"
                data-testid="chest-upgrade-bank"
                disabled={busy}
                onClick={onBank}
              >
                <Check size={16} aria-hidden="true" />
                Save to bank
              </button>
            </div>
          ) : (
            <p className="chest-safe-note">
              Strike the chest {remaining}{" "}
              {remaining === 1 ? "more time" : "more times"} to forge its
              rarity.
            </p>
          )}
        </footer>
      </div>
    </section>
  );
}
