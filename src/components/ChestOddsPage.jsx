import React, { useState } from "react";
import { ArrowLeft, Check, Coins } from "lucide-react";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_REWARD_TIERS,
  CHEST_SLOT_COUNT,
  bankedChestCount,
  chestOdds,
  chestTierRewards,
  tierAtLeast,
  tierLabel,
} from "../chests.js";
import { pathForSubpage } from "../router.js";
import { useFormatEP } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import "../chests.css";

function formatPercent(probability) {
  const pct = probability * 100;
  if (pct >= 99.95) return "100%";
  if (pct >= 10) return `${pct.toFixed(1)}%`;
  if (pct >= 1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(2)}%`;
}

function rewardTitle(entry, formatEP) {
  if (entry.kind === "ep") {
    return entry.min === entry.max
      ? `${formatEP(entry.min)} EP`
      : `${formatEP(entry.min)}–${formatEP(entry.max)} EP`;
  }
  if (entry.kind === "bpep") {
    return entry.min === entry.max
      ? `${entry.min.toLocaleString("en-US")} BPEP`
      : `${entry.min.toLocaleString("en-US")}–${entry.max.toLocaleString("en-US")} BPEP`;
  }
  if (entry.kind === "boost") {
    const name = entry.boost?.name ?? entry.boostId;
    return `${name} ×${entry.charges}`;
  }
  if (entry.kind === "pet") return `${tierLabel(entry.pool)} companion drop`;
  if (entry.kind === "aura") return entry.aura?.name ?? entry.auraId;
  return "Reward";
}

function rewardCategory(entry) {
  if (entry.kind === "ep") return "Currency";
  if (entry.kind === "bpep") return "Season Pass";
  if (entry.kind === "boost") return "Boost charge";
  if (entry.kind === "pet") return "Companion";
  if (entry.kind === "aura") return "Exclusive aura";
  return "Reward";
}

function rewardNote(entry, formatEP, owned = []) {
  if (entry.kind === "ep") {
    return entry.step
      ? `Added directly to your EP balance (steps of ${formatEP(entry.step)} EP).`
      : "Added directly to your EP balance.";
  }
  if (entry.kind === "bpep") {
    const fallback = Number.isFinite(entry.fallbackEP)
      ? ` Off-season pays ${formatEP(entry.fallbackEP)} EP.`
      : " Off-season pays EP instead.";
    return `Counts toward the active Season Pass (overflow banks Common Chests).${fallback}`;
  }
  if (entry.kind === "boost") {
    return entry.boost?.minutes && entry.boost?.mult
      ? `Banked charge · ${entry.boost.minutes} min at ×${entry.boost.mult} EP.`
      : "Added to your banked pass boosts.";
  }
  if (entry.kind === "pet") {
    const names = (entry.pets ?? []).map((pet) => pet.name).join(", ");
    const base = names ? `Pool: ${names}. ` : "";
    return `${base}Duplicate converts to ${formatEP(entry.duplicateEP)} EP.`;
  }
  if (entry.kind === "aura") {
    const has = entry.aura && owned.includes(entry.aura.id);
    return `${has ? "Owned · " : ""}Permanent chest-only aura. Duplicate converts to ${formatEP(entry.duplicateEP)} EP.`;
  }
  return "Added directly to your balance.";
}

export default function ChestOddsPage({ owned = [], chestStats, onBack }) {
  const formatEP = useFormatEP();
  const [selectedChestId, setSelectedChestId] = useState("all");
  const selectedChest =
    CHESTS.find((entry) => entry.id === selectedChestId) ?? null;
  const visibleTiers = selectedChest
    ? CHEST_REWARD_TIERS.filter((tier) =>
        tierAtLeast(tier, selectedChest.minTier),
      )
    : CHEST_REWARD_TIERS;
  const oddsByChest = new Map(
    CHESTS.map((chest) => [
      chest.id,
      new Map(chestOdds(chest).map((row) => [row.tier, row])),
    ]),
  );
  const backHref = pathForSubpage("shop", "chests");

  return (
    <section
      className="shop-category chest-odds-page"
      id="shop-chests-odds"
      tabIndex={-1}
      aria-label="Chest odds and rewards"
    >
      <div className="shop-section-heading chest-odds-heading">
        <div>
          <h2>Chest odds &amp; rewards</h2>
          <p>
            Every chest contains {CHEST_SLOT_COUNT} independent clickable slots.
            Each slot draws uniformly from the real scoring index at or above
            that chest&apos;s minimum rarity, then grants one reward from that
            rolled tier&apos;s table.
          </p>
        </div>
        <a
          href={backHref}
          className="secondary-button chest-odds-back"
          onClick={(event) => {
            if (!onBack || event.metaKey || event.ctrlKey || event.shiftKey)
              return;
            event.preventDefault();
            onBack();
          }}
        >
          <ArrowLeft size={14} aria-hidden="true" /> Back to Chests
        </a>
      </div>

      <div className="chest-odds-section">
        <div className="chest-odds-section-head">
          <h3>Rarity odds per slot</h3>
          <p>
            Trash is excluded from all chests. Badges, skills and companions do
            not modify chest draws or payouts.
          </p>
        </div>

        <div
          className="chest-odds-table-wrap"
          role="region"
          aria-label="Per-slot rarity odds by chest"
          tabIndex={0}
        >
          <table className="chest-odds-table">
            <thead>
              <tr>
                <th scope="col">Rolled rarity</th>
                {CHESTS.map((chest) => {
                  const freeCount = bankedChestCount(chestStats, chest.id);
                  return (
                    <th key={chest.id} scope="col">
                      <span className="chest-odds-col-title">
                        {chest.shortName}
                      </span>
                      <span className="chest-odds-col-price">
                        {formatEP(chest.price)} EP
                        {freeCount > 0 ? ` · ${freeCount} free` : ""}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {CHEST_REWARD_TIERS.map((tier) => (
                <tr key={tier}>
                  <th scope="row">
                    <span className={`chest-odds-tier-label is-tier-${tier}`}>
                      {tierLabel(tier)}
                    </span>
                  </th>
                  {CHESTS.map((chest) => {
                    const row = oddsByChest.get(chest.id)?.get(tier);
                    return (
                      <td
                        key={chest.id}
                        className={row ? "is-active" : "is-empty"}
                      >
                        {row ? formatPercent(row.probability) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="chest-odds-section">
        <div className="chest-odds-section-head">
          <h3>Rewards by rolled rarity</h3>
          <p>
            Filter by a specific chest to see only the tiers it can roll and the
            combined per-slot chance of each reward.
          </p>
        </div>

        <div
          className="chest-odds-filter"
          role="tablist"
          aria-label="Filter reward tables by chest"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedChestId === "all"}
            className={`chest-odds-tab${selectedChestId === "all" ? " is-active" : ""}`}
            onClick={() => setSelectedChestId("all")}
          >
            All tiers
          </button>
          {CHESTS.map((chest) => (
            <button
              key={chest.id}
              type="button"
              role="tab"
              aria-selected={selectedChestId === chest.id}
              className={`chest-odds-tab${selectedChestId === chest.id ? " is-active" : ""}`}
              onClick={() => setSelectedChestId(chest.id)}
            >
              {chest.name}
            </button>
          ))}
        </div>

        <div className="chest-odds-tier-list">
          {visibleTiers.map((tier) => {
            const rewards = chestTierRewards(tier);
            const tierRow = selectedChest
              ? oddsByChest.get(selectedChest.id)?.get(tier)
              : null;
            return (
              <article
                key={tier}
                className="chest-odds-tier-card"
                data-odds-tier={tier}
              >
                <header className="chest-odds-tier-head">
                  <div className="chest-odds-tier-title">
                    <span className={`chest-odds-tier-label is-tier-${tier}`}>
                      {tierLabel(tier)}
                    </span>
                    <span className="chest-odds-tier-count">
                      {rewards.length} possible{" "}
                      {rewards.length === 1 ? "reward" : "rewards"}
                    </span>
                  </div>
                  {tierRow && (
                    <span className="chest-odds-tier-chance">
                      {formatPercent(tierRow.probability)} per slot in{" "}
                      {selectedChest.name}
                    </span>
                  )}
                </header>

                <div className="chest-odds-table-wrap">
                  <table className="chest-odds-table is-compact">
                    <thead>
                      <tr>
                        <th scope="col">Reward</th>
                        <th scope="col">Type</th>
                        <th scope="col">Within tier</th>
                        {selectedChest && <th scope="col">Per slot</th>}
                        <th scope="col">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rewards.map((entry, idx) => (
                        <tr key={`${tier}-${entry.kind}-${idx}`}>
                          <td className="chest-odds-reward-name">
                            {entry.kind === "aura" && entry.aura?.swatch && (
                              <span
                                className="aura-swatch"
                                aria-hidden="true"
                                style={{
                                  "--swatch-a": entry.aura.swatch[0],
                                  "--swatch-b": entry.aura.swatch[1],
                                }}
                              />
                            )}
                            <span>{rewardTitle(entry, formatEP)}</span>
                          </td>
                          <td className="chest-odds-reward-type">
                            {rewardCategory(entry)}
                          </td>
                          <td className="chest-odds-num">
                            {formatPercent(entry.probability)}
                          </td>
                          {selectedChest && (
                            <td className="chest-odds-num">
                              {tierRow
                                ? formatPercent(
                                    tierRow.probability * entry.probability,
                                  )
                                : "—"}
                            </td>
                          )}
                          <td className="chest-odds-reward-note">
                            {rewardNote(entry, formatEP, owned)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="chest-odds-section">
        <div className="chest-odds-section-head">
          <h3>Exclusive chest auras</h3>
          <p>
            Permanently owned once unlocked and kept through Rebirth. Duplicate
            rolls pay EP automatically.
          </p>
        </div>

        <div className="shop-grid shop-grid-rows">
          {CHEST_AURAS.map((aura) => {
            const dropTier = CHEST_REWARD_TIERS.find((tier) =>
              chestTierRewards(tier).some(
                (entry) => entry.kind === "aura" && entry.auraId === aura.id,
              ),
            );
            const dropEntry = dropTier
              ? chestTierRewards(dropTier).find(
                  (entry) => entry.kind === "aura" && entry.auraId === aura.id,
                )
              : null;
            const eligible = dropTier
              ? CHESTS.filter((chest) => tierAtLeast(dropTier, chest.minTier))
              : [];
            const isOwned = owned.includes(aura.id);
            return (
              <article
                key={aura.id}
                className={`shop-card${isOwned ? " is-owned" : ""}`}
                data-odds-aura={aura.id}
              >
                <div className="shop-preview shop-preview-chest">
                  <ChestArt tier={dropTier ?? "common"} size={74} />
                </div>
                <div className="shop-card-body">
                  <div className="shop-item-title">
                    {aura.swatch && (
                      <span
                        className="aura-swatch"
                        aria-hidden="true"
                        style={{
                          "--swatch-a": aura.swatch[0],
                          "--swatch-b": aura.swatch[1],
                        }}
                      />
                    )}
                    <h3>{aura.name}</h3>
                    {isOwned && (
                      <span className="shop-state is-owned">
                        <Check size={12} aria-hidden="true" /> Owned
                      </span>
                    )}
                  </div>
                  <p className="shop-card-desc">{aura.description}</p>
                  <p className="shop-skill-effect">
                    {dropTier && (
                      <span className="shop-effect-chip">
                        {tierLabel(dropTier)} slot
                      </span>
                    )}
                    {dropEntry && (
                      <span className="shop-effect-chip">
                        {formatPercent(dropEntry.probability)} in tier
                      </span>
                    )}
                  </p>
                  {dropEntry && (
                    <div className="shop-price">
                      <Coins size={15} />
                      Duplicate: {formatEP(dropEntry.duplicateEP)} EP
                    </div>
                  )}
                  <small className="shop-item-note">
                    Available in:{" "}
                    {eligible.map((chest) => chest.shortName).join(", ")}
                  </small>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
