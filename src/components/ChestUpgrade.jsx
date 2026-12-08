import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import {
  CHEST_UPGRADE_CLICKS,
  SEASONAL_CHEST_UPGRADE_CHANCES,
  chestById,
  seasonalChestIdForTier,
  tierLabel,
} from "../chests.js";
import ChestArt from "./ChestArt.jsx";
import "../chests.css";

const IDLE_PROMPT_MS = 1750;
const TIER_TRACK = ["common", "rare", "epic"];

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
  const [lastOutcome, setLastOutcome] = useState(null);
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
      setLastOutcome(null);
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
    setLastOutcome({
      clickIndex: clicks + 1,
      tier: step.afterTier,
      upgraded: step.upgraded,
    });
    if (step.upgraded) {
      setUpgradeBanner(step.afterTier);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(
        () => setUpgradeBanner(null),
        950,
      );
    }
    onTap?.();
  }, [busy, clicks, currentTier, done, normalizedSteps, onTap, pendingUpgrade]);

  if (!pendingUpgrade) return null;

  const didUpgrade = pendingUpgrade.finalTier !== "common";
  const sealLabel = seasonNumber === 3 ? "III" : `S${seasonNumber}`;
  const nextChanceLabel =
    currentTier === "common"
      ? `${Math.round(SEASONAL_CHEST_UPGRADE_CHANCES.commonToRare * 100)}% chance → Rare`
      : currentTier === "rare"
        ? `${Math.round(SEASONAL_CHEST_UPGRADE_CHANCES.rareToEpic * 100)}% chance → Epic`
        : "Maximum Epic rarity reached!";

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
                : `Season ${seasonNumber} · Post-Lv. 30 overflow chest`}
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
            <div
              className="chest-upgrade-ladder"
              aria-label="Chest rarity ladder"
            >
              {TIER_TRACK.map((tier, idx) => {
                const reached = TIER_TRACK.indexOf(currentTier) >= idx;
                const active = currentTier === tier;
                return (
                  <React.Fragment key={tier}>
                    {idx > 0 && (
                      <ArrowRight
                        size={14}
                        className={`chest-upgrade-arrow ${reached ? "is-lit" : ""}`}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={[
                        "chest-upgrade-rung",
                        `is-tier-${tier}`,
                        reached ? "is-reached" : "",
                        active ? "is-current" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {active && <Sparkles size={12} aria-hidden="true" />}
                      {tierLabel(tier)}
                    </span>
                  </React.Fragment>
                );
              })}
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
            {!done && (
              <span className="chest-click-prompt is-large" aria-hidden="true">
                Strike! ({remaining})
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

              <span className="chest-upgrade-forge-panel">
                <span className="chest-upgrade-emblem-wrap">
                  <ChestArt
                    tier={currentTier}
                    seasonal
                    seasonNumber={seasonNumber}
                    size={58}
                  />
                  <span className="chest-upgrade-emblem-copy">
                    <strong>{tierLabel(currentTier)} Rarity</strong>
                    <small>
                      {done
                        ? `Guaranteed ${tierLabel(displayChest?.minTier ?? currentTier)}+ reward`
                        : nextChanceLabel}
                    </small>
                  </span>
                </span>

                <span className="chest-upgrade-seals">
                  {normalizedSteps.map((step, idx) => {
                    const used = idx < clicks;
                    const nextUp = idx === clicks && !done;
                    return (
                      <span
                        key={idx}
                        className={[
                          "chest-upgrade-seal-slot",
                          used ? "is-used" : "",
                          used && step.upgraded
                            ? `is-upgraded is-tier-${step.afterTier}`
                            : "",
                          nextUp ? "is-next" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <b>{idx + 1}</b>
                        <small>
                          {!used
                            ? "Ready"
                            : step.upgraded
                              ? `${tierLabel(step.afterTier)}!`
                              : "Hold"}
                        </small>
                      </span>
                    );
                  })}
                </span>
              </span>

              <span className="chest-vault-plinth">
                <span>SEASON {seasonNumber} FORGE</span>
                <span className="chest-upgrade-pips">
                  {normalizedSteps.map((step, idx) => {
                    const hit = idx < clicks;
                    return (
                      <i
                        key={idx}
                        className={[
                          hit ? "is-hit" : "",
                          hit && step.upgraded
                            ? `is-pip-${step.afterTier}`
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                    );
                  })}
                </span>
              </span>
            </span>
          </button>

          <div className="chest-upgrade-feedback" aria-live="polite">
            {lastOutcome ? (
              lastOutcome.upgraded ? (
                <span className={`is-upgraded is-tier-${lastOutcome.tier}`}>
                  Strike {lastOutcome.clickIndex}: Upgraded to{" "}
                  {tierLabel(lastOutcome.tier)}!
                </span>
              ) : (
                <span className="is-steady">
                  Strike {lastOutcome.clickIndex}: Held at{" "}
                  {tierLabel(lastOutcome.tier)}
                </span>
              )
            ) : (
              <span className="is-steady">
                Tap the chest {CHEST_UPGRADE_CLICKS} times to forge a higher
                rarity
              </span>
            )}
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
              Upgrades chest rarity only &middot; your 6-digit combination rolls
              when opened.
            </p>
          )}
        </footer>
      </div>
    </section>
  );
}
