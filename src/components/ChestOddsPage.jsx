import React, { useState } from "react";
import {
  ArrowLeft,
  Check,
  Coins,
  Gift,
  SkipForward,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_REWARD_TIERS,
  CHEST_SLOT_COUNT,
  REWARD_CATEGORIES,
  bankedChestCount,
  chestOdds,
  chestRewardCategoryMix,
  chestShopAuraPool,
  chestTierRewards,
  entryCategory,
  tierAtLeast,
  tierLabel,
  tierRewardCategoryMix,
} from "../chests.js";
import { pathForSubpage } from "../router.js";
import { useFormatEP } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import "../chests.css";

const TIER_CHART_COLORS = Object.freeze({
  common: "#94a3b8",
  uncommon: "#34d399",
  rare: "#3b82f6",
  epic: "#a855f7",
  anomaly: "#f97316",
  mythic: "#ec4899",
  godly: "#eab308",
});

function formatPercent(probability) {
  const pct = probability * 100;
  if (pct >= 99.95) return "100%";
  if (pct >= 10) return `${pct.toFixed(1)}%`;
  if (pct >= 1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(2)}%`;
}

function rewardTitle(entry, formatEP) {
  if (entry.kind === "ep") {
    const range =
      entry.min === entry.max
        ? `${formatEP(entry.min)} EP`
        : `${formatEP(entry.min)}–${formatEP(entry.max)} EP`;
    return entry.variant === "cache" ? `Vault Cache: ${range}` : range;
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
  if (entry.kind === "skip") {
    return (entry.count ?? 1) === 1
      ? "+1 Task Skip token"
      : `+${entry.count} Task Skip tokens`;
  }
  if (entry.kind === "chest") {
    return `Free ${entry.chest?.name ?? entry.chestId}`;
  }
  if (entry.kind === "pet") return `${tierLabel(entry.pool)} companion drop`;
  if (entry.kind === "shop-aura") return `${tierLabel(entry.pool)} Shop aura`;
  if (entry.kind === "aura") return entry.aura?.name ?? entry.auraId;
  return "Reward";
}

function rewardCategoryLabel(entry) {
  if (entry.kind === "ep" && entry.variant === "cache") return "Vault Cache";
  if (entry.kind === "ep") return "Currency";
  if (entry.kind === "bpep") return "Season Pass";
  if (entry.kind === "boost") return "Boost";
  if (entry.kind === "skip") return "Task Skip";
  if (entry.kind === "chest") return "Bonus Chest";
  if (entry.kind === "pet") return "Companion";
  if (entry.kind === "shop-aura") return "Shop Aura";
  if (entry.kind === "aura") return "Vault Aura";
  return "Reward";
}

function rewardNote(entry, formatEP, owned = []) {
  if (entry.kind === "ep") {
    const prefix =
      entry.variant === "cache" ? "Higher-payout EP jackpot. " : "";
    return entry.step
      ? `${prefix}Paid straight into EP balance (steps of ${formatEP(entry.step)} EP).`
      : `${prefix}Paid straight into EP balance.`;
  }
  if (entry.kind === "bpep") {
    const fallback = Number.isFinite(entry.fallbackEP)
      ? ` Off-season pays ~${formatEP(entry.fallbackEP)} EP.`
      : " Off-season pays EP instead.";
    return `Counts toward the active Season Pass (overflow banks Common Chests).${fallback}`;
  }
  if (entry.kind === "boost") {
    return entry.boost?.minutes && entry.boost?.mult
      ? `Banked charge · ${entry.boost.minutes} min at ×${entry.boost.mult} EP.`
      : "Added to your banked pass boosts.";
  }
  if (entry.kind === "skip") {
    return `Swap any open task from its pool. If holding the maximum (4), converts to ${formatEP(entry.duplicateEP)} EP.`;
  }
  if (entry.kind === "chest") {
    return "Banked as a free chest you can open anytime in Shop → Chests.";
  }
  if (entry.kind === "pet") {
    const names = (entry.pets ?? []).map((pet) => pet.name).join(", ");
    const base = names ? `Pool: ${names}. ` : "";
    return `${base}Duplicate converts to ${formatEP(entry.duplicateEP)} EP.`;
  }
  if (entry.kind === "shop-aura") {
    const list = entry.auras ?? [];
    const ownedCount = list.filter((item) => owned.includes(item.id)).length;
    const names = list.map((item) => item.name).join(", ");
    return `Permanent regular Shop pool (${ownedCount}/${list.length} owned): ${names}. Prefers unowned; duplicate pays ${formatEP(entry.duplicateEP)} EP.`;
  }
  if (entry.kind === "aura") {
    const has = entry.aura && owned.includes(entry.aura.id);
    return `${has ? "Owned · " : ""}Permanent chest-exclusive aura. Duplicate converts to ${formatEP(entry.duplicateEP)} EP.`;
  }
  return "Added directly to your balance.";
}

function RewardIcon({ entry }) {
  if (entry.kind === "aura" && entry.aura?.swatch) {
    return (
      <span
        className="chest-odds-swatch"
        style={{
          background: `linear-gradient(135deg, ${entry.aura.swatch[0]}, ${entry.aura.swatch[1]})`,
        }}
        aria-hidden="true"
      />
    );
  }
  if (entry.kind === "shop-aura") {
    return (
      <span className="chest-odds-mini-swatches" aria-hidden="true">
        {(entry.auras ?? []).slice(0, 3).map((item) => (
          <i
            key={item.id}
            style={{
              background: `linear-gradient(135deg, ${item.swatch[0]}, ${item.swatch[1]})`,
            }}
          />
        ))}
      </span>
    );
  }
  if (entry.kind === "chest") {
    return <Gift size={14} className="chest-odds-icon" aria-hidden="true" />;
  }
  if (entry.kind === "skip") {
    return (
      <SkipForward size={14} className="chest-odds-icon" aria-hidden="true" />
    );
  }
  if (entry.kind === "boost") {
    return <Zap size={14} className="chest-odds-icon" aria-hidden="true" />;
  }
  if (entry.kind === "ep") {
    return <Coins size={14} className="chest-odds-icon" aria-hidden="true" />;
  }
  return <Sparkles size={14} className="chest-odds-icon" aria-hidden="true" />;
}

const SHOP_AURA_TIERS = ["rare", "epic", "anomaly", "mythic", "godly"];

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
            Every chest holds {CHEST_SLOT_COUNT} independent vertical reel
            slots. Each slot pulls uniformly from the scoring index at or above
            that chest&apos;s minimum rarity, then awards one drop from that
            tier&apos;s table — including regular permanent Shop auras, Vault
            Cache EP, Task Skips, bonus chests, companions and exclusive Vault
            auras.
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
          <h3>Visual chest breakdown</h3>
          <p>
            Compare rarity distributions and overall reward-type mixes per slot
            across all five chests.
          </p>
        </div>

        <div className="chest-odds-overview-grid">
          {CHESTS.map((chest) => {
            const odds = chestOdds(chest);
            const mix = chestRewardCategoryMix(chest);
            const freeCount = bankedChestCount(chestStats, chest.id);
            const isSelected = selectedChestId === chest.id;
            return (
              <article
                key={chest.id}
                className={`chest-overview-card is-tier-${chest.tier}${isSelected ? " is-selected" : ""}`}
              >
                <div className="chest-overview-top">
                  <div className="chest-overview-art">
                    <ChestArt tier={chest.tier} size={48} />
                  </div>
                  <div className="chest-overview-meta">
                    <h4>{chest.name}</h4>
                    <span className="chest-overview-price">
                      {formatEP(chest.price)} EP
                      {freeCount > 0 && (
                        <strong className="chest-overview-free">
                          {" "}
                          · {freeCount} free
                        </strong>
                      )}
                    </span>
                    <small>Min: {tierLabel(chest.minTier)}+</small>
                  </div>
                </div>

                <div className="chest-chart-block">
                  <span className="chest-chart-caption">
                    Rarity share / slot
                  </span>
                  <div
                    className="chest-stacked-bar"
                    role="img"
                    aria-label={`${chest.name} rarity odds: ${odds
                      .map(
                        (row) =>
                          `${row.label} ${formatPercent(row.probability)}`,
                      )
                      .join(", ")}`}
                  >
                    {odds.map((row) => (
                      <span
                        key={row.tier}
                        className="chest-stacked-seg"
                        style={{
                          width: `${Math.max(row.percent, row.percent > 0 ? 0.8 : 0)}%`,
                          background: TIER_CHART_COLORS[row.tier],
                        }}
                        title={`${row.label}: ${formatPercent(row.probability)}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="chest-chart-block">
                  <span className="chest-chart-caption">Reward mix / slot</span>
                  <div
                    className="chest-stacked-bar"
                    role="img"
                    aria-label={`${chest.name} reward mix: ${mix
                      .map(
                        (item) => `${item.label} ${item.percent.toFixed(1)}%`,
                      )
                      .join(", ")}`}
                  >
                    {mix.map((item) => (
                      <span
                        key={item.id}
                        className="chest-stacked-seg"
                        style={{
                          width: `${Math.max(item.percent, item.percent > 0 ? 0.8 : 0)}%`,
                          background: item.color,
                        }}
                        title={`${item.label}: ${item.percent.toFixed(2)}%`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="secondary-button chest-overview-filter"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSelectedChestId((current) =>
                      current === chest.id ? "all" : chest.id,
                    )
                  }
                >
                  {isSelected ? "Showing this chest" : "Inspect odds"}
                </button>
              </article>
            );
          })}
        </div>

        <div className="chest-chart-legends">
          <div className="chest-legend-row" aria-label="Rarity colors">
            <span className="chest-legend-title">Rarities:</span>
            {CHEST_REWARD_TIERS.map((tier) => (
              <span key={tier} className="chest-legend-item">
                <i style={{ background: TIER_CHART_COLORS[tier] }} />
                {tierLabel(tier)}
              </span>
            ))}
          </div>
          <div className="chest-legend-row" aria-label="Reward category colors">
            <span className="chest-legend-title">Rewards:</span>
            {REWARD_CATEGORIES.map((category) => (
              <span key={category.id} className="chest-legend-item">
                <i style={{ background: category.color }} />
                {category.label}
              </span>
            ))}
          </div>
        </div>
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
                        {row ? (
                          <div className="chest-odds-cell-bar">
                            <span
                              className="chest-odds-cell-fill"
                              style={{
                                width: `${Math.min(100, row.percent)}%`,
                                background: TIER_CHART_COLORS[tier],
                              }}
                              aria-hidden="true"
                            />
                            <span className="chest-odds-cell-text">
                              {formatPercent(row.probability)}
                            </span>
                          </div>
                        ) : (
                          "—"
                        )}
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
        <div className="chest-odds-section-head chest-odds-filter-head">
          <div>
            <h3>Rewards by rolled rarity</h3>
            <p>
              {selectedChest
                ? `Showing eligible tiers and exact per-slot chances inside ${selectedChest.name}.`
                : "Filter by a specific chest to see combined per-slot drop chances alongside each tier's internal table."}
            </p>
          </div>
          <div
            className="chest-odds-filters"
            role="tablist"
            aria-label="Filter reward tables by chest"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedChestId === "all"}
              className={`chest-odds-filter${selectedChestId === "all" ? " is-active" : ""}`}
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
                className={`chest-odds-filter${selectedChestId === chest.id ? " is-active" : ""}`}
                onClick={() => setSelectedChestId(chest.id)}
              >
                {chest.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="chest-odds-tier-grid">
          {visibleTiers.map((tier) => {
            const rewards = chestTierRewards(tier);
            const tierMix = tierRewardCategoryMix(tier);
            const tierProb = selectedChest
              ? (oddsByChest.get(selectedChest.id)?.get(tier)?.probability ?? 0)
              : null;
            return (
              <article
                key={tier}
                data-odds-tier={tier}
                className={`chest-odds-tier-card is-tier-${tier}`}
              >
                <header className="chest-odds-tier-card-head">
                  <div>
                    <span className={`chest-odds-tier-label is-tier-${tier}`}>
                      {tierLabel(tier)}
                    </span>
                    <span className="chest-odds-tier-sub">
                      {rewards.length} reward entries
                    </span>
                  </div>
                  {tierProb !== null && (
                    <span className="chest-odds-tier-chance">
                      {formatPercent(tierProb)} / slot
                    </span>
                  )}
                </header>

                <div
                  className="chest-stacked-bar is-slim"
                  role="img"
                  aria-label={`${tierLabel(tier)} reward breakdown`}
                >
                  {tierMix.map((item) => (
                    <span
                      key={item.id}
                      className="chest-stacked-seg"
                      style={{
                        width: `${item.percent}%`,
                        background: item.color,
                      }}
                      title={`${item.label}: ${item.percent.toFixed(1)}%`}
                    />
                  ))}
                </div>

                <div className="chest-odds-table-wrap">
                  <table className="chest-odds-table chest-odds-subtable">
                    <thead>
                      <tr>
                        <th scope="col">Reward</th>
                        <th scope="col">Type</th>
                        <th scope="col">Within tier</th>
                        {selectedChest && <th scope="col">Per slot</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {rewards.map((entry, idx) => {
                        const catId = entryCategory(entry);
                        const catDef = REWARD_CATEGORIES.find(
                          (item) => item.id === catId,
                        );
                        const combined =
                          tierProb !== null
                            ? tierProb * entry.probability
                            : null;
                        return (
                          <tr key={`${tier}-${entry.kind}-${idx}`}>
                            <td>
                              <div className="chest-odds-reward-title">
                                <RewardIcon entry={entry} />
                                <span>{rewardTitle(entry, formatEP)}</span>
                              </div>
                              <p className="chest-odds-reward-note">
                                {rewardNote(entry, formatEP, owned)}
                              </p>
                            </td>
                            <td>
                              <span
                                className="chest-odds-cat-pill"
                                style={{
                                  "--cat-color": catDef?.color ?? "#64748b",
                                }}
                              >
                                {rewardCategoryLabel(entry)}
                              </span>
                            </td>
                            <td className="chest-odds-num">
                              <div className="chest-odds-micro-wrap">
                                <span>{formatPercent(entry.probability)}</span>
                                <span
                                  className="chest-odds-micro-track"
                                  aria-hidden="true"
                                >
                                  <i
                                    style={{
                                      width: `${Math.min(100, entry.percent)}%`,
                                      background: catDef?.color ?? "#64748b",
                                    }}
                                  />
                                </span>
                              </div>
                            </td>
                            {selectedChest && (
                              <td className="chest-odds-num">
                                {formatPercent(combined)}
                              </td>
                            )}
                          </tr>
                        );
                      })}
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
          <h3>Exclusive Vault auras</h3>
          <p>
            Permanent chest-only auras that cannot be bought directly. Kept
            across Rebirth and converted to EP if you already own them.
          </p>
        </div>

        <div className="chest-odds-aura-grid">
          {CHEST_AURAS.map((aura) => {
            const tier =
              CHEST_REWARD_TIERS.find((t) =>
                chestTierRewards(t).some(
                  (entry) => entry.kind === "aura" && entry.auraId === aura.id,
                ),
              ) ?? "rare";
            const isOwned = owned.includes(aura.id);
            return (
              <div
                key={aura.id}
                data-odds-aura={aura.id}
                className={`chest-odds-aura-card is-tier-${tier}${isOwned ? " is-owned" : ""}`}
              >
                <span
                  className="chest-odds-aura-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${aura.swatch[0]}, ${aura.swatch[1]})`,
                  }}
                  aria-hidden="true"
                />
                <div className="chest-odds-aura-copy">
                  <div className="chest-odds-aura-head">
                    <strong>{aura.name}</strong>
                    {isOwned && (
                      <span className="chest-odds-owned-tag">
                        <Check size={12} aria-hidden="true" /> Owned
                      </span>
                    )}
                  </div>
                  <p>{aura.description}</p>
                  <small>
                    Drops on <b>{tierLabel(tier)}</b> slot · Duplicate:{" "}
                    {formatEP(aura.duplicateEP)} EP
                  </small>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="chest-odds-section">
        <div className="chest-odds-section-head">
          <h3>Regular Shop auras inside chests</h3>
          <p>
            All 26 permanent standard Shop auras can also drop inside chests on
            matching tiers (retired seasonal and event-only auras are excluded).
            Pools prefer unowned auras first.
          </p>
        </div>

        <div className="chest-shop-pool-grid">
          {SHOP_AURA_TIERS.map((tier) => {
            const auras = chestShopAuraPool(tier);
            const entry = chestTierRewards(tier).find(
              (item) => item.kind === "shop-aura",
            );
            const ownedInPool = auras.filter((item) =>
              owned.includes(item.id),
            ).length;
            return (
              <article
                key={tier}
                className={`chest-shop-pool-card is-tier-${tier}`}
              >
                <header className="chest-shop-pool-head">
                  <span className={`chest-odds-tier-label is-tier-${tier}`}>
                    {tierLabel(tier)} slot
                  </span>
                  <small>
                    {ownedInPool}/{auras.length} owned
                    {entry
                      ? ` · ${formatPercent(entry.probability)} in tier`
                      : ""}
                  </small>
                </header>
                <ul className="chest-shop-pool-list">
                  {auras.map((aura) => {
                    const isOwned = owned.includes(aura.id);
                    return (
                      <li
                        key={aura.id}
                        className={isOwned ? "is-owned" : undefined}
                      >
                        <span
                          className="chest-odds-swatch"
                          style={{
                            background: `linear-gradient(135deg, ${aura.swatch[0]}, ${aura.swatch[1]})`,
                          }}
                          aria-hidden="true"
                        />
                        <span className="chest-shop-pool-name">
                          {aura.name}
                        </span>
                        <span className="chest-shop-pool-price">
                          {isOwned ? (
                            <>
                              <Check size={11} aria-hidden="true" /> Owned
                            </>
                          ) : (
                            `${formatEP(aura.price)} EP`
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {entry && (
                  <p className="chest-shop-pool-dup">
                    All owned duplicate payout: {formatEP(entry.duplicateEP)} EP
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
