import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  Coins,
  History,
  Infinity as InfinityIcon,
  Lock,
  RotateCcw,
  ShieldCheck,
  RefreshCw,
  Target,
  Undo2,
  Wallet,
} from "lucide-react";
import {
  BADGE_TOTAL,
  REBIRTH_BONUS_PER_REBIRTH,
  REBIRTH_STARTER_EP,
  REBIRTH_STEPS,
  REBIRTH_TOTAL,
  ROLLBACK_AFTER_PRESTIGES,
  ROLLBACK_BONUS,
  SURPLUS_BANKED_CAP,
  SURPLUS_BANKED_EP_STEP,
  SURPLUS_START_SHARE,
  ULTRA_BONUS_PER_REBIRTH,
  cycleStarterEp,
  discoveredCount,
  nextRebirthSkill,
  nextStep,
  blendedPercent,
  rebirthBlocker,
  rebirthHandedBackPurchases,
  rebirthKeptPurchases,
  rebirthProgress,
  rebirthRequirement,
  rebirthSurplus,
  rebirthUnlocked,
  rollbackAvailable,
  rollbackBlocker,
  rollbackRequirement,
  prestigeBenefits,
  rollbackBenefits,
  ultraRebirthAvailable,
  ultraRebirthBlocker,
  ultraRebirthRequirement,
} from "../rebirth.js";
import {
  rebirthSkill,
  skillById,
  skillEffectChips,
  skillEffectSummary,
} from "../skills.js";
import { productById } from "../shop-data.js";
import {
  BATTLE_PASS_LEVELS,
  battlePassSeason,
  passLevelForXp,
} from "../battle-pass.js";
import { PETS } from "../pets.js";
import { cycleStats } from "../profile-stats.js";
import { formatEP, formatEPCompact } from "../roll-data.js";
import { gameNow } from "../game-clock.js";
import { LegendMark, InfinityMark } from "./game-icons.jsx";
import "../rebirth.css";

function Reward({ step, earned, current }) {
  const skill = rebirthSkill(step);
  if (!skill) return null;
  const bonus = Math.round(REBIRTH_BONUS_PER_REBIRTH * 100);
  return (
    <span className={`rebirth-reward ${earned ? "is-earned" : ""}`}>
      <span className="rebirth-reward-chip">
        {skillEffectChips(skill)[0]} · +{bonus}% EP
      </span>
      <span className="rebirth-reward-copy">
        <strong>{skill.name}</strong>
        <span>{skillEffectSummary(skill)}</span>
      </span>
      <span className="rebirth-reward-starter">
        <Wallet size={12} aria-hidden="true" />
        {formatEPCompact(REBIRTH_STEPS[step - 1].ep)} EP earned in the cycle ·{" "}
        {formatEPCompact(REBIRTH_STARTER_EP * step)} EP to start
      </span>
      {earned ? (
        <Check size={14} aria-label="Unlocked" />
      ) : current ? (
        <ArrowRight size={14} aria-label="Unlocks with this rebirth" />
      ) : (
        <Lock size={13} aria-label="Not unlocked yet" />
      )}
    </span>
  );
}

function when(at) {
  if (!at) return "—";
  return new Date(at).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function StageTeaser({ target, rollbackUnlocked }) {
  return (
    <section
      className="rebirth-block rebirth-teaser"
      data-teaser={target}
      aria-labelledby="rebirth-teaser-title"
    >
      <div className="rebirth-teaser-fade" aria-hidden="true">
        <InfinityMark size={34} />
        <span />
        <span />
      </div>
      <p id="rebirth-teaser-title" className="rebirth-teaser-line">
        Wait, but there is more...
      </p>
      {target === "rollback" && (
        <p className="rebirth-teaser-hint">
          {rollbackUnlocked
            ? "Rollback is the last stage."
            : "One last stage is still ahead."}
        </p>
      )}
    </section>
  );
}

export default function Rebirth({ progress, onAction, onDone, navigate }) {
  const count = discoveredCount(progress);
  const rebirths = progress.rebirths ?? 0;
  const ultras = progress.ultraRebirths ?? 0;
  const rollbacks = progress.rollbacks ?? 0;
  const requirement = rebirthRequirement(rebirths);
  const ladderComplete = !requirement;

  const rollbackShown = ladderComplete && ultras >= ROLLBACK_AFTER_PRESTIGES;

  const lastStage = rollbackShown;

  const prestigeSpan = rollbackShown
    ? "until a Rollback"
    : "kept through every rebirth";
  const unlocked = rebirthUnlocked(progress);
  const [now, setNow] = useState(gameNow),
    [open, setOpen] = useState(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const dialog = useRef(null),
    busy = useRef(false);
  const blocker = unlocked ? rebirthBlocker(progress, now) : "";
  const ultraBlocker = ultraRebirthBlocker(progress, now);
  const ultraReady = ultraRebirthAvailable(progress, now);
  const rollbackBlock = rollbackBlocker(progress, now);
  const rollbackReady = rollbackAvailable(progress, now);
  const modeBlocker =
    open === "rollback"
      ? rollbackBlock
      : open === "ultra"
        ? ultraBlocker
        : blocker;
  useEffect(() => {
    if (!unlocked) return;
    setNow(gameNow());
    const timer = setInterval(() => setNow(gameNow()), 1000);
    return () => clearInterval(timer);
  }, [unlocked, progress.cooldownUntil]);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const step = nextStep(progress) ?? ultraRebirthRequirement();
  const target = step.badges;
  const epTarget = step.ep;
  const remaining = Math.max(0, target - count);
  const blend = rebirthProgress(progress);
  const percent = blend.percent;
  const reward = nextRebirthSkill(rebirths);
  const surplusBanked = progress.surplusBanked ?? 0;
  const rollbackPercent = Math.round(ROLLBACK_BONUS * 100 * rollbacks);
  const bonusNow = Math.round(
    REBIRTH_BONUS_PER_REBIRTH * 100 * rebirths +
      ULTRA_BONUS_PER_REBIRTH * 100 * ultras +
      rollbackPercent +
      surplusBanked,
  );

  const cycle = useMemo(() => cycleStats(progress), [progress]);
  const cycleEp = cycle.earned;
  const epRemaining = Math.max(0, epTarget - cycleEp);
  const epPercent = Math.min(
    100,
    Math.round((cycleEp / Math.max(1, epTarget)) * 100),
  );
  const badgePercent = Math.min(
    100,
    Math.round((count / Math.max(1, target)) * 100),
  );
  const anyStepReady = ladderComplete
    ? lastStage
      ? rollbackReady
      : ultraReady
    : !blocker;
  const activeStatusMessage = ladderComplete
    ? lastStage
      ? rollbackBlock
      : ultraBlocker
    : blocker;
  const owned = progress.owned ?? [];
  const keptPurchases = rebirthKeptPurchases(owned);
  const keptAuras = keptPurchases.filter(
    (id) => productById.get(id)?.kind === "aura",
  );
  const keptLooks = keptPurchases.filter(
    (id) => productById.get(id)?.kind === "pet-variant",
  );
  const handedBack = rebirthHandedBackPurchases(owned);
  const ownedValue = handedBack.reduce(
    (sum, id) => sum + (productById.get(id)?.price ?? 0),
    0,
  );
  const passLevel = passLevelForXp(progress.battlePass?.xp ?? 0);
  const season = battlePassSeason(now);

  const previewGate = epTarget;
  const rawPreviewSurplus = rebirthSurplus(
    cycleEp,
    previewGate,
    lastStage ? "rollback" : ladderComplete ? "prestige" : "rebirth",
  );
  const previewSurplus = lastStage
    ? { ...rawPreviewSurplus, starterBonus: 0 }
    : rawPreviewSurplus;
  const dialogGate =
    open === "rollback"
      ? rollbackRequirement().ep
      : open === "ultra"
        ? ultraRebirthRequirement().ep
        : epTarget;
  const rawDialogSurplus = rebirthSurplus(
    cycleEp,
    dialogGate,
    open === "rollback"
      ? "rollback"
      : open === "ultra"
        ? "prestige"
        : "rebirth",
  );
  const dialogSurplus =
    open === "rollback"
      ? { ...rawDialogSurplus, starterBonus: 0 }
      : rawDialogSurplus;
  const pets = (progress.pets ?? []).length;
  const keptSkills = (progress.skills ?? []).filter(
    (id) => skillById.get(id)?.source !== "shop",
  ).length;
  const starter = cycleStarterEp(rebirths + 1, ultras);

  const ultraStarter = cycleStarterEp(0, ultras + 1);

  const rollbackStarter = 0;
  const starterGain = ladderComplete ? ultraStarter - starter : starter;
  const keeps = [
    ["Activity history", "every roll, unlock and purchase, cycle after cycle"],
    ...(ladderComplete
      ? []
      : [
          [
            "Rebirth ladder",
            `your rebirths, their skills and the +${Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% EP each`,
          ],
        ]),
    ["Aura collection", "every owned look, including the one you are wearing"],
    [
      "Battle Pass",
      `season ${season.index} stays at level ${passLevel}, with its missions, claims and premium track`,
    ],
    ...(keptLooks.length
      ? [
          [
            "Pass cosmetics",
            `${keptLooks.length} permanent look${keptLooks.length === 1 ? "" : "s"} from the pass, kept like any aura`,
          ],
        ]
      : []),
    ...(ladderComplete && !lastStage
      ? [["Prestige bonus", `+10% EP per prestige, ${prestigeSpan}`]]
      : []),
    ...(rollbacks > 0
      ? [["Rollback bonus", `+${rollbackPercent}% EP, forever`]]
      : []),
    ["Profile and all-time EP", "your account's story is never rewritten"],
  ];
  const resets = [
    ["Badge collection", "rediscover it in the new cycle"],
    ...(ladderComplete
      ? [
          [
            "Rebirth ladder",
            `all ${REBIRTH_TOTAL} rungs, their skills and the +${Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% EP each — climb it again`,
          ],
        ]
      : []),
    ...(lastStage
      ? [
          [
            "Prestiges",
            `all ${ROLLBACK_AFTER_PRESTIGES}, with their +10% EP each — earn them again before the next Rollback`,
          ],
        ]
      : []),
    [
      "Other purchases",
      "upgrades, tools and shop skills — never auras or pass rewards",
    ],
    ["Companions", "found or bought, they start over too"],
    [
      "Wallet EP",
      lastStage
        ? "starts at 0 EP"
        : "the balance restarts at the ladder's starting sum",
    ],
  ];
  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    const mode = open;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const result = await onAction(
        mode === "rollback"
          ? { type: "rollback", expectedRollbacks: rollbacks }
          : mode === "ultra"
            ? { type: "ultra-rebirth", expectedUltraRebirths: ultras }
            : { type: "rebirth", expectedRebirths: rebirths },
      );
      if (result.ok) {
        setOpen(null);
        const granted = result.granted
          ? skillById.get(result.granted)?.name
          : "";
        const surplusNote =
          dialogSurplus.starterBonus > 0
            ? ` The surplus over the gate paid ${formatEP(dialogSurplus.starterBonus)} EP${
                dialogSurplus.bankedBonus > 0
                  ? ` and +${Math.round(dialogSurplus.bankedBonus * 100)}% EP forever`
                  : ""
              }.`
            : "";
        const message =
          mode === "rollback"
            ? `Rollback ${rollbacks + 1} complete. The wallet starts at 0 EP; the rebirth ladder and the prestiges start over. You keep +${Math.round(ROLLBACK_BONUS * 100 * (rollbacks + 1))}% permanent banked EP${dialogSurplus.bankedBonus ? ` and gain +${Math.round(dialogSurplus.bankedBonus * 100)}% from surplus` : ""}.`
            : mode === "ultra"
              ? `Prestige ${ultras + 1}. Your permanent bonus is now +${Math.round(
                  ULTRA_BONUS_PER_REBIRTH * 100 * (ultras + 1) + surplusBanked,
                )}% EP, the rebirth ladder starts over, and you start with ${formatEP(ultraStarter + dialogSurplus.starterBonus)} EP.${surplusNote}`
              : granted
                ? `Rebirth ${rebirths + 1} complete: ${granted} unlocked, +${Math.round(
                    REBIRTH_BONUS_PER_REBIRTH * 100,
                  )}% EP for the ladder and ${formatEP(starter + dialogSurplus.starterBonus)} EP to start.${surplusNote}`
                : `Rebirth ${rebirths + 1} complete: +${Math.round(
                    REBIRTH_BONUS_PER_REBIRTH * 100,
                  )}% EP for the ladder and ${formatEP(starter + dialogSurplus.starterBonus)} EP to start.${surplusNote}`;

        onDone(message, {
          ultra: mode === "ultra",
          rollback: mode === "rollback",
        });
      } else setError(result.message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (!unlocked) return null;

  return (
    <section
      className={`rebirth-page ${anyStepReady ? "is-ready" : ""} ${
        lastStage
          ? "is-rollback-stage"
          : ladderComplete
            ? "is-prestige-stage"
            : ""
      }`}
      aria-label="Rebirth"
    >
      <div className="rebirth-hero">
        <div className="rebirth-hero-copy">
          <span className="eyebrow">
            {lastStage
              ? "THE LAST STAGE"
              : ladderComplete
                ? "LADDER COMPLETE"
                : `STEP ${rebirths + 1} OF ${REBIRTH_TOTAL}${
                    rollbacks > 0
                      ? ` · AFTER ROLLBACK ${rollbacks}`
                      : ultras > 0
                        ? ` · AFTER PRESTIGE ${ultras}`
                        : ""
                  }`}
          </span>
          <h2>
            {lastStage && rollbacks > 0
              ? `${rollbacks} Rollback${rollbacks === 1 ? "" : "s"} taken`
              : ladderComplete
                ? `Rebirth ${REBIRTH_TOTAL} of ${REBIRTH_TOTAL} done`
                : `Rebirth ${rebirths + 1}`}
          </h2>
          {lastStage ? (
            <p>
              The Rollback is the infinite stage of the loop. It restarts the
              run from zero with another +{Math.round(ROLLBACK_BONUS * 100)}%
              permanent EP, and you can take it again and again without limit.
              Your history and Rollback bonuses stay; the rebirth ladder and the
              three prestiges start over. This Rollback asks for{" "}
              <b>{target} badges</b> and <b>{formatEP(epTarget)} EP</b> earned
              in this cycle.
            </p>
          ) : (
            <p>
              The collection and the run start over — the wallet, the upgrades,
              the companions. Your history, your rebirths, your auras, your
              Battle Pass season and every permanent bonus stay, and each rung
              pays a skill, +{Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% EP
              for as long as the ladder stands and the EP to start the next
              cycle. This step asks for <b>{target} badges</b> and{" "}
              <b>{formatEP(epTarget)} EP</b> earned in this cycle.
            </p>
          )}
          <div className="rebirth-actions">
            {ladderComplete && ultras < ROLLBACK_AFTER_PRESTIGES && (
              <button
                className="primary-button rebirth-ultra"
                disabled={!ultraReady}
                title={ultraBlocker || undefined}
                onClick={() => {
                  setError("");
                  setOpen("ultra");
                }}
              >
                <InfinityIcon size={15} /> Prestige
              </button>
            )}
            {rollbackShown && (
              <button
                className="primary-button rebirth-rollback"
                disabled={!rollbackReady}
                title={rollbackBlock || undefined}
                onClick={() => {
                  setError("");
                  setOpen("rollback");
                }}
              >
                <Undo2 size={15} /> Rollback
              </button>
            )}
            {
              <>
                <button
                  className="primary-button"
                  disabled={!!blocker}
                  onClick={() => {
                    setError("");
                    setOpen("rebirth");
                  }}
                >
                  <RotateCcw size={15} /> Rebirth
                </button>
                {activeStatusMessage && (
                  <span className="rebirth-blocker" role="status">
                    {activeStatusMessage}
                  </span>
                )}
              </>
            }
          </div>

          <dl className="rebirth-cycle">
            <div>
              <dt>This cycle began</dt>
              <dd>{when(cycle.startedAt)}</dd>
            </div>
            <div>
              <dt>Rolls this cycle</dt>
              <dd>{cycle.rolls.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>Badges found</dt>
              <dd>{cycle.badges}</dd>
            </div>
            <div>
              <dt>Best roll</dt>
              <dd>
                {cycle.bestRoll
                  ? `${cycle.bestRoll.number.toLocaleString("en-US")} · ${formatEP(cycle.bestRoll.ep)} EP`
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>
        <div className="rebirth-hero-progress">
          <div
            className={`rebirth-gauge ${anyStepReady ? "is-ready" : ""}`}
            style={{ "--fill": `${percent}%` }}
            role="img"
            aria-label={`${percent}% of this step: ${count} of ${target} badges and ${formatEPCompact(cycleEp)} of ${formatEPCompact(epTarget)} EP`}
          >
            <span>{percent}%</span>
            <small>{anyStepReady ? "ready" : "badges and EP"}</small>
          </div>
          <dl className="rebirth-figures">
            <div>
              <dt>Badges discovered</dt>
              <dd>
                {count} / {target}
              </dd>
            </div>
            <div>
              <dt>Still to find</dt>
              <dd>{remaining}</dd>
            </div>
            <div>
              <dt>EP earned this cycle</dt>
              <dd>
                {formatEPCompact(cycleEp)} / {formatEPCompact(epTarget)}
              </dd>
            </div>
            <div>
              <dt>Rebirths done</dt>
              <dd>
                {rebirths} / {REBIRTH_TOTAL}
              </dd>
            </div>
            <div>
              <dt>Permanent EP bonus</dt>
              <dd>{bonusNow > 0 ? `+${bonusNow}%` : "—"}</dd>
            </div>
          </dl>
          <div className="rebirth-meters">
            <div className="rebirth-meter">
              <div className="rebirth-meter-head">
                <span>
                  {remaining
                    ? `${remaining} badge${remaining === 1 ? "" : "s"} still to find`
                    : "Badges for this step: done"}
                </span>
                <span>{badgePercent}%</span>
              </div>
              <span className="rebirth-meter-bar" aria-hidden="true">
                <span style={{ width: `${badgePercent}%` }} />
              </span>
            </div>
            <div className="rebirth-meter">
              <div className="rebirth-meter-head">
                <span>
                  {epRemaining
                    ? `${formatEP(epRemaining)} EP still to earn`
                    : "EP earned this cycle: done"}
                </span>
                <span>{epPercent}%</span>
              </div>
              <span className="rebirth-meter-bar" aria-hidden="true">
                <span style={{ width: `${epPercent}%` }} />
              </span>
            </div>
          </div>
        </div>
      </div>

      <section
        className="rebirth-block rebirth-preview"
        aria-labelledby="rebirth-preview-title"
      >
        <header>
          <h3 id="rebirth-preview-title">
            <Coins size={16} />{" "}
            {lastStage
              ? "If you Rollback right now"
              : ladderComplete
                ? "If you prestige right now"
                : "If you rebirth right now"}
          </h3>
          <p>Your save, your numbers.</p>
        </header>
        <div className="rebirth-preview-grid">
          <article className="rebirth-preview-card is-reset">
            <h4>
              <ArrowDown size={13} /> You hand back
            </h4>
            <ul>
              <li>
                <strong>{formatEP(progress.balance ?? 0)} EP</strong>
                <small>in your wallet</small>
              </li>
              <li>
                <strong>
                  {handedBack.length} purchase
                  {handedBack.length === 1 ? "" : "s"}
                </strong>
                <small>
                  {handedBack.length
                    ? `${formatEP(ownedValue)} EP of upgrades`
                    : "nothing to hand back"}
                </small>
              </li>
              <li>
                <strong>
                  {pets} companion{pets === 1 ? "" : "s"}
                </strong>
                <small>of {PETS.length} in the shelf</small>
              </li>
              <li>
                <strong>{count} badges</strong>
                <small>of {BADGE_TOTAL} discovered</small>
              </li>
            </ul>
          </article>
          <article className="rebirth-preview-card is-keep">
            <h4>
              <ShieldCheck size={13} /> You keep
            </h4>
            <ul>
              <li>
                <strong>{(progress.history ?? []).length} entries</strong>
                <small>of activity history</small>
              </li>
              <li>
                <strong>
                  {rebirths} rebirth{rebirths === 1 ? "" : "s"}
                  {ladderComplete || ultras > 0
                    ? ` · ${ultras} prestige${ultras === 1 ? "" : "s"}`
                    : ""}
                  {rollbacks > 0
                    ? ` · ${rollbacks} Rollback${rollbacks === 1 ? "" : "s"}`
                    : ""}
                </strong>
                <small>and the +{bonusNow}% EP they already paid</small>
              </li>
              <li>
                <strong>
                  {keptSkills} ladder skill{keptSkills === 1 ? "" : "s"}
                </strong>
                <small>earned, never bought</small>
              </li>
              <li>
                <strong>
                  {keptAuras.length} aura{keptAuras.length === 1 ? "" : "s"}
                  {keptLooks.length > 0 &&
                    ` · ${keptLooks.length} pass look${keptLooks.length === 1 ? "" : "s"}`}
                </strong>
                <small>kept, including your equipped look</small>
              </li>
              <li>
                <strong>
                  Pass level {passLevel} / {BATTLE_PASS_LEVELS}
                </strong>
                <small>
                  {season.name} carries on, with every claim and mission
                </small>
              </li>
              <li>
                <strong>{formatEP(progress.totalEarned ?? 0)} EP</strong>
                <small>earned all-time on this account</small>
              </li>
            </ul>
          </article>
          <article className="rebirth-preview-card is-gain">
            <h4>
              <RefreshCw size={13} /> You gain
            </h4>
            <ul>
              <li>
                <strong>
                  {reward
                    ? reward.name
                    : lastStage
                      ? `Rollback ${rollbacks + 1}`
                      : "Prestige title"}
                </strong>
                <small>
                  {reward
                    ? skillEffectSummary(reward)
                    : lastStage
                      ? "permanent stage milestone on your profile"
                      : "unlocks a new ladder cycle with permanent prestige"}
                </small>
              </li>
              <li>
                <strong>
                  +
                  {Math.round(
                    (lastStage
                      ? ROLLBACK_BONUS
                      : ladderComplete
                        ? ULTRA_BONUS_PER_REBIRTH
                        : REBIRTH_BONUS_PER_REBIRTH) * 100,
                  )}
                  % banked EP
                </strong>
                <small>
                  {bonusNow > 0
                    ? `from +${bonusNow}% to +${bonusNow + Math.round((lastStage ? ROLLBACK_BONUS : ladderComplete ? ULTRA_BONUS_PER_REBIRTH : REBIRTH_BONUS_PER_REBIRTH) * 100)}%`
                    : "on every roll you bank"}
                </small>
              </li>
              {previewSurplus.surplus > 0 && !lastStage && (
                <li>
                  <strong>
                    +{formatEP(previewSurplus.starterBonus)} EP surplus
                  </strong>
                  <small>
                    {Math.round(SURPLUS_START_SHARE * 100)}% of the{" "}
                    {formatEP(previewSurplus.surplus)} EP this cycle scored over
                    the gate
                    {previewSurplus.bankedBonus > 0
                      ? `, plus +${Math.round(previewSurplus.bankedBonus * 100)}% EP forever`
                      : ""}
                  </small>
                </li>
              )}
              <li>
                <strong>
                  {formatEP(
                    (lastStage ? 0 : ladderComplete ? ultraStarter : starter) +
                      previewSurplus.starterBonus,
                  )}{" "}
                  EP
                </strong>
                <small>
                  {lastStage
                    ? "the wallet starts at zero"
                    : ladderComplete
                      ? `to start the next run (+${formatEP(starterGain)} more than a rung)`
                      : "waiting in your wallet when the cycle begins"}
                </small>
              </li>
              <li>
                <strong>{formatEP(cycle.earned)} EP</strong>
                <small>
                  scored by this cycle's {cycle.rolls}{" "}
                  {cycle.rolls === 1 ? "roll" : "rolls"}
                </small>
              </li>
            </ul>
          </article>
        </div>
        <p className="rebirth-preview-note">
          <Target size={13} aria-hidden="true" />

          <span>
            This step asks for <b>{target} badges</b> ({count} found) and{" "}
            <b>{formatEP(epTarget)} EP</b> earned in this cycle —{" "}
            {formatEP(cycleEp)} scored by {cycle.rolls}{" "}
            {cycle.rolls === 1 ? "roll" : "rolls"}. The EP is a mark of
            progress, not a spend: the wallet restarts on the starting sum
            either way.
            {previewSurplus.surplus > 0 && (
              <>
                {" "}
                Over the gate by <b>{formatEP(previewSurplus.surplus)} EP</b> —
                the surplus adds{" "}
                <b>{formatEP(previewSurplus.starterBonus)} EP</b> to the new
                wallet
                {previewSurplus.bankedBonus > 0 && (
                  <>
                    {" "}
                    and{" "}
                    <b>
                      +{Math.round(previewSurplus.bankedBonus * 100)}% EP
                    </b>{" "}
                    forever
                  </>
                )}
                .
              </>
            )}
          </span>
        </p>
      </section>

      <section className="rebirth-block" aria-labelledby="rebirth-ladder-title">
        <header>
          <h3 id="rebirth-ladder-title">
            <LegendMark size={16} /> The ladder
          </h3>
          <p>
            Each step asks for a slice of the {BADGE_TOTAL}-badge collection and
            EP earned from rolls this cycle, and grants a skill found nowhere
            else, a permanent +{Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% EP
            and the sum the next cycle starts with. Each rung prints its exact
            badge count beside the percentage, and task and pass payouts never
            count towards a gate. No purchase is ever required. Whatever the
            cycle scores <em>over</em> the gate is surplus:{" "}
            {Math.round(SURPLUS_START_SHARE * 100)}% joins the new wallet, and
            every {formatEP(SURPLUS_BANKED_EP_STEP)} of it banks +1% EP forever,
            up to +{Math.round(SURPLUS_BANKED_CAP * 100)}% on a single rebirth.{" "}
            {ladderComplete && "Prestige banks up to +20%."}{" "}
            {rollbackShown &&
              "Rollback banks up to +30% while still starting its wallet at zero."}{" "}
            There is no lifetime cap.
          </p>
        </header>
        <ol className="rebirth-ladder">
          {REBIRTH_STEPS.slice(0, Math.min(REBIRTH_TOTAL, 4 + rebirths)).map(
            (rung, index) => {
              const isFaded = index === 3 + rebirths;
              const state =
                index < rebirths
                  ? "is-done"
                  : index === rebirths
                    ? "is-current"
                    : isFaded
                      ? "is-locked is-faded"
                      : "is-locked";
              const needed = Math.ceil(BADGE_TOTAL * rung.badges);

              const stepPercent =
                index < rebirths
                  ? 100
                  : blendedPercent(
                      count,
                      blend.earned,
                      rebirthRequirement(index),
                    );
              return (
                <li
                  key={`${index}-${rebirths}`}
                  className={state}
                  style={{ "--rung-index": index }}
                  data-faded={isFaded || undefined}
                  aria-hidden={isFaded || undefined}
                >
                  <span className="rebirth-rung-mark">
                    {index < rebirths ? (
                      <Check size={13} />
                    ) : index === rebirths ? (
                      <ArrowRight size={13} />
                    ) : (
                      <Lock size={12} />
                    )}
                  </span>
                  <span className="rebirth-rung-head">
                    <span className="rebirth-rung-name">#{index + 1}</span>
                    <span className="rebirth-rung-percent">
                      {Math.round(rung.badges * 100)}% of the collection
                    </span>
                    <span className="rebirth-rung-badges">
                      {needed} badges · {formatEPCompact(rung.ep)} roll EP
                    </span>
                  </span>
                  <span className="rebirth-rung-bar" aria-hidden="true">
                    <span
                      style={{
                        width: `${index < rebirths ? 100 : stepPercent}%`,
                      }}
                    />
                  </span>
                  <span className="rebirth-rung-skill">
                    <Reward
                      step={index + 1}
                      earned={index < rebirths}
                      current={index === rebirths}
                    />
                  </span>
                </li>
              );
            },
          )}
        </ol>
      </section>

      <div className="rebirth-columns">
        <section className="rebirth-block" aria-labelledby="rebirth-keep-title">
          <header>
            <h3 id="rebirth-keep-title">
              <ShieldCheck size={16} /> What a rebirth keeps
            </h3>
            <p>Everything but the run.</p>
          </header>
          <ul className="rebirth-list is-keep">
            {keeps.map(([title, detail]) => (
              <li key={title}>
                <Check size={14} />
                <span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section
          className="rebirth-block"
          aria-labelledby="rebirth-reset-title"
        >
          <header>
            <h3 id="rebirth-reset-title">
              <RotateCcw size={16} /> What it resets
            </h3>
            <p>The run, never the account.</p>
          </header>
          <ul className="rebirth-list is-reset">
            {resets.map(([title, detail]) => (
              <li key={title}>
                <ArrowDown size={14} />
                <span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {ladderComplete ? (
        <section
          className="rebirth-block"
          aria-labelledby="rebirth-ultra-title"
        >
          <header>
            <h3 id="rebirth-ultra-title">
              <RefreshCw size={16} /> After the ladder: Prestige
            </h3>
            <p>
              Finish all {REBIRTH_TOTAL} steps, then find{" "}
              {ultraRebirthRequirement().badges} badges and earn{" "}
              {formatEPCompact(ultraRebirthRequirement().ep)} EP in one cycle,
              and you can take the same fresh start at the top of the ladder —
              for a bonus that never resets, and a bigger sum to begin with.
              Prestige can be repeated {ROLLBACK_AFTER_PRESTIGES} times, and the
              third closes it for good.
            </p>
          </header>
          <div className="rebirth-ultra-card">
            <div className="rebirth-ultra-figure">
              <InfinityMark size={30} />
              <strong>+{ULTRA_BONUS_PER_REBIRTH * 100}% EP</strong>
              <span>per prestige, {prestigeSpan}</span>
            </div>
            <ul
              className="rebirth-list rebirth-benefits"
              aria-label="Prestige benefits"
            >
              {prestigeBenefits(progress).map((benefit) => (
                <li key={benefit.id}>
                  <Check size={14} />
                  <span>
                    <strong>{benefit.title}</strong>
                    <small>{benefit.detail}</small>
                  </span>
                </li>
              ))}
            </ul>
            {ladderComplete && (
              <p className="rebirth-ultra-state" role="status">
                {ultraReady
                  ? `Prestige ${ultras + 1} is ready: the badges and the EP are both there.`
                  : ultraBlocker}
              </p>
            )}
          </div>
        </section>
      ) : (
        <StageTeaser
          target={ultras > 0 ? "rollback" : "prestige"}
          rollbackUnlocked={ultras >= ROLLBACK_AFTER_PRESTIGES}
        />
      )}

      {rollbackShown && (
        <section
          className="rebirth-block rebirth-rollback-block"
          aria-labelledby="rebirth-rollback-title"
        >
          <header>
            <h3 id="rebirth-rollback-title">
              <Undo2 size={16} /> The last stage: Rollback
            </h3>
            <p>
              Three prestiges are done, so the Rollback is open. It takes the
              run back to zero, pays the biggest bonus in the game, and it can
              be taken again and again.
            </p>
          </header>
          <div className="rebirth-ultra-card rebirth-rollback-card">
            <div className="rebirth-ultra-figure rebirth-rollback-figure">
              <InfinityMark size={30} />
              <strong>+{Math.round(ROLLBACK_BONUS * 100)}% EP</strong>
              <span>per Rollback, forever</span>
            </div>
            <ul
              className="rebirth-list rebirth-benefits"
              aria-label="Rollback benefits"
            >
              {rollbackBenefits(progress).map((benefit) => (
                <li key={benefit.id}>
                  <Check size={14} />
                  <span>
                    <strong>{benefit.title}</strong>
                    <small>{benefit.detail}</small>
                  </span>
                </li>
              ))}
            </ul>
            <p className="rebirth-ultra-state" role="status">
              {rollbacks > 0
                ? `Taken ${rollbacks} time${rollbacks === 1 ? "" : "s"}. `
                : ""}
              {rollbackReady
                ? "The Rollback is ready: the badges and the EP are both there."
                : rollbackBlock}
            </p>
          </div>
        </section>
      )}

      {(ladderComplete || ultras > 0 || rollbacks > 0) && (
        <section
          className="rebirth-block rebirth-legacy"
          aria-labelledby="rebirth-legacy-title"
        >
          <header>
            <h3 id="rebirth-legacy-title">
              <RefreshCw size={16} /> Your prestige legacy
            </h3>
            <p>What this account carries past the top of the ladder.</p>
          </header>
          <div className="rebirth-legacy-grid">
            <dl className="rebirth-legacy-figures">
              <div>
                <dt>Prestiges</dt>
                <dd>{ultras}</dd>
              </div>
              {(rollbackShown || rollbacks > 0) && (
                <div>
                  <dt>Rollback</dt>
                  <dd>{rollbacks > 0 ? `${rollbacks} taken` : "Not taken"}</dd>
                </div>
              )}
              <div>
                <dt>Permanent EP bonus</dt>
                <dd>{bonusNow > 0 ? `+${bonusNow}%` : "—"}</dd>
              </div>
              <div>
                <dt>Banked from surplus</dt>
                <dd>{surplusBanked > 0 ? `+${surplusBanked}%` : "—"}</dd>
              </div>
              <div>
                <dt>
                  {ultras >= ROLLBACK_AFTER_PRESTIGES
                    ? "Next Rollback starts with"
                    : "Next prestige starts with"}
                </dt>
                <dd>
                  {formatEPCompact(
                    ultras >= ROLLBACK_AFTER_PRESTIGES ? 0 : ultraStarter,
                  )}{" "}
                  EP
                </dd>
              </div>
            </dl>
            <ul className="rebirth-list is-keep">
              <li>
                {ultras > 0 || rollbacks > 0 ? (
                  <Check size={14} />
                ) : (
                  <Lock size={14} />
                )}
                <span>
                  <strong>Prestige title</strong>
                  <small>
                    {ultras > 0 || rollbacks > 0
                      ? "Showing on your profile, and only there."
                      : "Unlocks with your first prestige."}
                  </small>
                </span>
              </li>
              <li>
                {ultras > 0 ? <Check size={14} /> : <ArrowRight size={14} />}
                <span>
                  <strong>+10% EP and +1,000,000 EP per prestige</strong>
                  <small>
                    {ultras > 0
                      ? `Stacked ${ultras} time${ultras === 1 ? "" : "s"}: +${Math.round(ULTRA_BONUS_PER_REBIRTH * 100 * ultras)}% EP, ${prestigeSpan}.`
                      : "The next one starts the run with both."}
                  </small>
                </span>
              </li>
            </ul>
          </div>
        </section>
      )}

      <p className="rebirth-history-note">
        <History size={13} aria-hidden="true" /> A rebirth never erases your
        activity history; only bulk delete does.{" "}
        {(progress.history ?? []).length.toLocaleString("en-US")} entries so
        far, and this cycle began {when(cycle.startedAt)}.
      </p>

      <dialog
        ref={dialog}
        className="shop-confirm rebirth-confirm"
        aria-labelledby="rebirth-title"
        onCancel={(event) => {
          event.preventDefault();
          if (!pending) setOpen(null);
        }}
      >
        <form onSubmit={submit}>
          <h2 id="rebirth-title">
            {open === "rollback"
              ? "Rollback?"
              : open === "ultra"
                ? `Prestige ${ultras + 1}?`
                : `Rebirth ${rebirths + 1}?`}
          </h2>
          {open === "rollback" ? (
            <>
              <p>
                The Rollback is the last stage of the game, and you can take it
                again and again. The run starts over from zero, for another
                permanent bonus. It costs {rollbackRequirement().badges} badges
                and {formatEP(rollbackRequirement().ep)} EP earned in this
                cycle.
              </p>
              <ul>
                <li>
                  <strong>Reset:</strong> your EP, your badges, every upgrade,
                  tool, shop skill and companion. Owned auras and pass rewards
                  stay.
                </li>
                <li>
                  <strong>Keep:</strong> your profile, your activity history,
                  your owned auras, your Battle Pass season and your {rollbacks}{" "}
                  Rollback
                  {rollbacks === 1 ? "" : "s"}, with their permanent bonuses.
                </li>
                <li>
                  <strong>Ladder and prestiges:</strong> all {REBIRTH_TOTAL}{" "}
                  rebirths, their skills and their +
                  {Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% each, and the{" "}
                  {ultras} prestiges with their +10% each go back to zero. Climb
                  it all again before the next Rollback.
                </li>
                <li>
                  <strong>Gain:</strong>{" "}
                  <strong>+{Math.round(ROLLBACK_BONUS * 100)}% EP</strong> more
                  on every banked roll, forever, and{" "}
                  <strong>{formatEP(rollbackStarter)} EP</strong> to start the
                  new cycle.
                </li>
                <li>
                  <strong>Opens again:</strong> the next Rollback is ready once
                  the ladder, three prestiges and the same gate are done again.
                </li>
                {dialogSurplus.bankedBonus > 0 && (
                  <li>
                    <strong>Surplus:</strong> +
                    {Math.round(dialogSurplus.bankedBonus * 100)}% permanent
                    banked EP. No EP is transferred to the new wallet.
                  </li>
                )}
              </ul>
            </>
          ) : open === "ultra" ? (
            <>
              <p>
                The run starts over again, from the top of the ladder, and you
                get something permanent in return. It costs{" "}
                {ultraRebirthRequirement().badges} badges and{" "}
                {formatEP(ultraRebirthRequirement().ep)} EP earned in this
                cycle.
              </p>
              <ul>
                <li>
                  <strong>Reset:</strong> your EP, your badges, every upgrade,
                  tool, shop skill and companion. Owned auras and pass rewards
                  stay.
                </li>
                <li>
                  <strong>Keep:</strong> your profile, your activity history,
                  your owned auras, your Battle Pass season and every Prestige
                  bonus.
                </li>
                <li>
                  <strong>Ladder:</strong> all {REBIRTH_TOTAL} rebirths, their
                  skills and their +
                  {Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% each go back to
                  zero. Climb it again before the next Prestige.
                </li>
                <li>
                  <strong>Gain:</strong>{" "}
                  <strong>
                    +{Math.round(ULTRA_BONUS_PER_REBIRTH * 100 * (ultras + 1))}%
                    EP
                  </strong>{" "}
                  on every banked roll, {prestigeSpan}, and{" "}
                  <strong>{formatEP(ultraStarter)} EP</strong> to start the new
                  cycle.
                </li>
                {dialogSurplus.surplus > 0 && (
                  <li>
                    <strong>Surplus:</strong> the cycle scored{" "}
                    {formatEP(dialogSurplus.surplus)} EP over the gate, so{" "}
                    <strong>{formatEP(dialogSurplus.starterBonus)} EP</strong>{" "}
                    joins the new wallet
                    {dialogSurplus.bankedBonus > 0 && (
                      <>
                        {" "}
                        and{" "}
                        <strong>
                          +{Math.round(dialogSurplus.bankedBonus * 100)}% EP
                        </strong>{" "}
                        lands forever
                      </>
                    )}
                    .
                  </li>
                )}
              </ul>
            </>
          ) : (
            <>
              <p>
                The run starts over; the account keeps everything it did. This
                step costs {target} badges and {formatEP(epTarget)} EP earned in
                this cycle — both are already met.
              </p>
              <ul>
                <li>
                  <strong>Reset:</strong> the badge collection, every purchase
                  except auras and pass rewards, the companions and the{" "}
                  {formatEP(progress.balance ?? 0)} EP in your wallet.
                </li>
                <li>
                  <strong>Keep:</strong> the activity history, your rebirths
                  with their skills, your auras, your Battle Pass season and
                  every permanent EP bonus.
                </li>
                <li>
                  <strong>Gain:</strong>{" "}
                  {reward ? (
                    <>
                      <strong>{reward.name}</strong>,{" "}
                    </>
                  ) : (
                    ""
                  )}
                  +{Math.round(REBIRTH_BONUS_PER_REBIRTH * 100)}% EP on every
                  banked roll, and <strong>{formatEP(starter)} EP</strong> to
                  start the cycle.
                </li>
                {dialogSurplus.surplus > 0 && (
                  <li>
                    <strong>Surplus:</strong> the cycle scored{" "}
                    {formatEP(dialogSurplus.surplus)} EP over the gate, so{" "}
                    <strong>{formatEP(dialogSurplus.starterBonus)} EP</strong>{" "}
                    joins the new wallet
                    {dialogSurplus.bankedBonus > 0 && (
                      <>
                        {" "}
                        and{" "}
                        <strong>
                          +{Math.round(dialogSurplus.bankedBonus * 100)}% EP
                        </strong>{" "}
                        lands forever
                      </>
                    )}
                    .
                  </li>
                )}
              </ul>
            </>
          )}
          {!progress.profile && (
            <p>
              Guest progress is never saved, so this resets nothing permanent.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          {modeBlocker && <p role="status">{modeBlocker}</p>}
          <div className="purchase-actions">
            <button
              type="button"
              className="secondary-button"
              autoFocus
              disabled={pending}
              onClick={() => setOpen(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="danger-button"
              disabled={pending || !!modeBlocker}
            >
              {pending
                ? "Saving…"
                : open === "rollback"
                  ? "Confirm Rollback"
                  : open === "ultra"
                    ? "Confirm prestige"
                    : "Confirm rebirth"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
