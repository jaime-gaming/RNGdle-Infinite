import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Coins,
  FastForward,
  Heart,
  Package,
  Palette,
  Sparkles,
  Ticket,
  Zap,
} from "lucide-react";
import { BATTLE_PASS_CURRENT_SEASON, passBoostById } from "../battle-pass.js";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_BPEP_FALLBACK_EP,
  CHEST_DIGIT_COUNT,
  CHEST_REWARD_TABLES,
  CHEST_REWARD_TIERS,
  REWARD_CATEGORIES,
  SEASONAL_REWARD_TABLES,
  SHOP_AURA_CATALOG,
  SHOP_AURA_POOLS,
  chestAuraById,
  chestAuraOdds,
  chestById,
  chestRewardMix,
  expectedChestValue,
  rewardCategoryOf,
  seasonAuraById,
  seasonAurasForSeason,
  seasonalChestsForSeason,
  tierColor,
  tierDistributionForChest,
  tierLabel,
} from "../chests.js";
import { pathForShelfFamily } from "../router.js";
import { useFormatEP } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import NumberBox from "./NumberBox.jsx";
import "../chests.css";

function formatPercent(probability) {
  const pct = probability * 100;
  if (pct <= 0) return "0%";
  if (pct >= 10) return `${pct.toFixed(1)}%`;
  if (pct >= 1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(3)}%`;
}

function rewardIcon(entry) {
  if (entry.kind === "ep" && entry.variant === "cache")
    return <Sparkles size={13} aria-hidden="true" />;
  if (entry.kind === "ep") return <Coins size={13} aria-hidden="true" />;
  if (entry.kind === "bpep") return <Ticket size={13} aria-hidden="true" />;
  if (entry.kind === "boost") return <Zap size={13} aria-hidden="true" />;
  if (entry.kind === "skip")
    return <FastForward size={13} aria-hidden="true" />;
  if (entry.kind === "chest") return <Package size={13} aria-hidden="true" />;
  if (entry.kind === "pet") return <Heart size={13} aria-hidden="true" />;
  if (entry.kind === "shop-aura" || entry.kind === "season-aura")
    return <Palette size={13} aria-hidden="true" />;
  return <Sparkles size={13} aria-hidden="true" />;
}

function rewardDescription(entry, formatEP) {
  if (entry.kind === "ep") {
    const label = entry.variant === "cache" ? "EP Cache" : "EP";
    return {
      title: `${formatEP(entry.min)} – ${formatEP(entry.max)} ${label}`,
      note: `Steps of ${formatEP(entry.step)} EP`,
    };
  }
  if (entry.kind === "bpep") {
    return {
      title: `${entry.min.toLocaleString("en-US")} – ${entry.max.toLocaleString("en-US")} BPEP`,
      note: `Off-season: ${CHEST_BPEP_FALLBACK_EP} EP per BPEP`,
    };
  }
  if (entry.kind === "boost") {
    const boost = passBoostById(entry.boostId);
    const qty = entry.charges === 1 ? "1 charge" : `${entry.charges} charges`;
    return {
      title: `${boost?.name ?? entry.boostId} (${qty})`,
      note: boost ? `×${boost.mult} banked EP · ${boost.minutes}m` : "",
    };
  }
  if (entry.kind === "skip") {
    return {
      title: `${entry.count ?? 1} Task Skip`,
      note: `If at max held (4): +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "chest") {
    const target = chestById.get(entry.chestId);
    return {
      title: `Bonus ${target?.name ?? entry.chestId}`,
      note: "Banked free; kept across Rebirth",
    };
  }
  if (entry.kind === "pet") {
    return {
      title: "Unowned companion",
      note: `All owned: +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "shop-aura") {
    const count = (SHOP_AURA_POOLS[entry.poolTier] ?? []).length;
    return {
      title: `${tierLabel(entry.poolTier)} Shop aura (${count} in pool)`,
      note: `All owned: +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "season-aura") {
    const aura = seasonAuraById.get(entry.auraId);
    return {
      title: `${aura?.name ?? entry.auraId} (Season 3 aura)`,
      note: `Already owned: +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "aura") {
    const aura = chestAuraById.get(entry.auraId);
    return {
      title: `${aura?.name ?? entry.auraId} (Vault aura)`,
      note: `Already owned: +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  return { title: "Reward", note: "" };
}

function ChestSummaryCards({ chests, formatEP }) {
  return (
    <div className="odds-compare-grid">
      {chests.map((chest) => {
        const dist = tierDistributionForChest(chest);
        const mix = chestRewardMix(chest);
        const ev = expectedChestValue(chest);
        return (
          <article
            key={chest.id}
            className={`odds-chest-card is-tier-${chest.tier}${chest.seasonal ? " is-seasonal" : ""}`}
          >
            <div className="odds-chest-card-head">
              <ChestArt
                tier={chest.tier}
                seasonal={Boolean(chest.seasonal)}
                seasonNumber={chest.seasonNumber ?? 3}
                size={52}
              />
              <div>
                <h3>{chest.name}</h3>
                <span>
                  {chest.seasonal
                    ? "Pass only · not sold"
                    : `${formatEP(chest.price)} EP`}
                </span>
              </div>
            </div>

            <div className="odds-chest-metrics">
              <div>
                <small>Floor</small>
                <strong>{tierLabel(chest.minTier)}+</strong>
              </div>
              <div>
                <small>Avg. return</small>
                <strong>{formatEP(Math.round(ev.expectedEP))} EP</strong>
              </div>
              <div>
                <small>{chest.seasonal ? "Ref. ratio" : "EV ratio"}</small>
                <strong>{(ev.ratio * 100).toFixed(1)}%</strong>
              </div>
            </div>

            <div className="odds-bar-block">
              <div className="odds-bar-label">
                <span>Number rarity odds</span>
                <span>{dist.length} tiers</span>
              </div>
              <div className="odds-stacked-bar" role="presentation">
                {dist.map((row) => (
                  <span
                    key={row.tier}
                    style={{
                      width: `${Math.max(row.probability * 100, 0.8)}%`,
                      backgroundColor: tierColor(row.tier),
                    }}
                    title={`${row.label}: ${formatPercent(row.probability)}`}
                  />
                ))}
              </div>
            </div>

            <div className="odds-bar-block">
              <div className="odds-bar-label">
                <span>Reward mix</span>
                <span>1 per chest</span>
              </div>
              <div className="odds-stacked-bar" role="presentation">
                {mix.map((row) => (
                  <span
                    key={row.id}
                    style={{
                      width: `${Math.max(row.probability * 100, 0.8)}%`,
                      backgroundColor: row.color,
                    }}
                    title={`${row.label}: ${formatPercent(row.probability)}`}
                  />
                ))}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function TierMatrix({ chests }) {
  const rows = useMemo(() => {
    const byChest = new Map(
      chests.map((chest) => [
        chest.id,
        new Map(
          tierDistributionForChest(chest).map((entry) => [
            entry.tier,
            entry.probability,
          ]),
        ),
      ]),
    );
    return CHEST_REWARD_TIERS.map((tier) => ({
      tier,
      label: tierLabel(tier),
      values: chests.map((chest) => byChest.get(chest.id)?.get(tier) ?? 0),
    }));
  }, [chests]);

  return (
    <div className="odds-table-wrap">
      <table className="odds-table">
        <thead>
          <tr>
            <th>Drawn rarity</th>
            {chests.map((chest) => (
              <th key={chest.id}>{chest.shortName}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.tier}>
              <td>
                <span className="odds-tier-dot-label">
                  <i style={{ backgroundColor: tierColor(row.tier) }} />
                  {row.label}
                </span>
              </td>
              {row.values.map((prob, idx) => (
                <td
                  key={chests[idx].id}
                  className={prob === 0 ? "is-zero" : ""}
                >
                  {prob === 0 ? (
                    "—"
                  ) : (
                    <div className="odds-cell-bar">
                      <span
                        className="odds-cell-fill"
                        style={{
                          width: `${Math.min(100, Math.max(2, prob * 100))}%`,
                          backgroundColor: tierColor(row.tier),
                        }}
                      />
                      <span className="odds-cell-text">
                        {formatPercent(prob)}
                      </span>
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RewardTierGrid({ tableMap, formatEP, markDataAttr = true }) {
  const categoryColor = useMemo(
    () => new Map(REWARD_CATEGORIES.map((item) => [item.id, item.color])),
    [],
  );

  return (
    <div className="odds-tier-grid">
      {CHEST_REWARD_TIERS.map((tier) => {
        const entries = tableMap[tier] ?? [];
        const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
        return (
          <article
            key={tier}
            className={`odds-tier-card is-tier-${tier}`}
            data-odds-tier={markDataAttr ? tier : undefined}
          >
            <header className="odds-tier-head">
              <h3>
                <i style={{ backgroundColor: tierColor(tier) }} />
                {tierLabel(tier)}
              </h3>
              <span>{entries.length} drops</span>
            </header>
            <ul className="odds-tier-list">
              {entries.map((entry, idx) => {
                const pct = total > 0 ? (entry.weight / total) * 100 : 0;
                const copy = rewardDescription(entry, formatEP);
                const cat = rewardCategoryOf(entry);
                const color = categoryColor.get(cat) ?? tierColor(tier);
                return (
                  <li key={idx} className="odds-tier-row">
                    <div className="odds-tier-row-top">
                      <span className="odds-tier-row-title">
                        <span className="odds-row-ico" style={{ color }}>
                          {rewardIcon(entry)}
                        </span>
                        {copy.title}
                      </span>
                      <span className="odds-tier-row-pct">
                        {pct.toFixed(pct % 1 === 0 ? 0 : 1)}%
                      </span>
                    </div>
                    <div className="odds-micro-bar" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.max(1.5, pct)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                    {copy.note && (
                      <small className="odds-tier-row-note">{copy.note}</small>
                    )}
                  </li>
                );
              })}
            </ul>
          </article>
        );
      })}
    </div>
  );
}

export default function ChestOddsPage({ owned = [], onBack }) {
  const formatEP = useFormatEP();
  const [tableScope, setTableScope] = useState("shop");
  const shopHref = pathForShelfFamily("shop", "chests");
  const currentSeason = BATTLE_PASS_CURRENT_SEASON;
  const seasonalChests = useMemo(
    () => seasonalChestsForSeason(currentSeason.id),
    [currentSeason.id],
  );
  const seasonalAuras = useMemo(
    () => seasonAurasForSeason(currentSeason.id),
    [currentSeason.id],
  );
  const seasonalTable = SEASONAL_REWARD_TABLES[currentSeason.id];
  const ownedSet = useMemo(() => new Set(owned), [owned]);
  const ownedShopCount = SHOP_AURA_CATALOG.filter((aura) =>
    ownedSet.has(aura.id),
  ).length;
  const ownedVaultCount = CHEST_AURAS.filter((aura) =>
    ownedSet.has(aura.id),
  ).length;

  const activeLegend = useMemo(
    () =>
      REWARD_CATEGORIES.filter((cat) =>
        tableScope === "shop"
          ? cat.id !== "season-aura"
          : cat.id !== "shop-aura" && cat.id !== "aura",
      ),
    [tableScope],
  );

  return (
    <section className="chest-odds-page" aria-label="Chest odds and rewards">
      <div className="odds-top-bar">
        <a
          href={shopHref}
          className="secondary-button odds-back-link"
          onClick={(event) => {
            if (!onBack || event.metaKey || event.ctrlKey || event.shiftKey)
              return;
            event.preventDefault();
            onBack();
          }}
        >
          <ArrowLeft size={14} aria-hidden="true" /> Back to Chests
        </a>
        <div
          className="odds-scope-switch"
          role="tablist"
          aria-label="Chest category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tableScope === "shop"}
            className={tableScope === "shop" ? "is-active" : ""}
            onClick={() => setTableScope("shop")}
          >
            Shop chests ({CHESTS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tableScope === "season"}
            className={tableScope === "season" ? "is-active" : ""}
            onClick={() => setTableScope("season")}
          >
            Season {currentSeason.index} pass chests ({seasonalChests.length})
          </button>
        </div>
      </div>

      <header className="odds-header">
        <h1>Chest odds &amp; rewards</h1>
        <p>
          Each chest holds {CHEST_DIGIT_COUNT} vertical digit wheels that form
          one number between 0 and 1,000,000 at or above the chest floor. Once
          all six digits stop, its exact rarity determines the reward table and
          the chest opens with one reward. Only number and rarity count; badges,
          skills and companions do not apply.
        </p>
      </header>

      <div className="odds-legend" aria-label="Reward color key">
        {activeLegend.map((cat) => (
          <span key={cat.id} className="odds-legend-chip">
            <i style={{ backgroundColor: cat.color }} />
            {cat.label}
          </span>
        ))}
      </div>

      {tableScope === "shop" ? (
        <>
          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Shop chests at a glance</h2>
              <span>Bought with EP · Uniform draw over matching numbers</span>
            </div>
            <ChestSummaryCards chests={CHESTS} formatEP={formatEP} />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Number rarity matrix</h2>
              <span>Chance the 6-digit number lands in each tier</span>
            </div>
            <TierMatrix chests={CHESTS} />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Shop chest rewards by rarity</h2>
              <span>Weights sum to 100% in every tier</span>
            </div>
            <RewardTierGrid
              tableMap={CHEST_REWARD_TABLES}
              formatEP={formatEP}
              markDataAttr
            />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Vault exclusive auras</h2>
              <span>
                {ownedVaultCount}/{CHEST_AURAS.length} owned · Permanent, kept
                across Rebirth
              </span>
            </div>
            <div className="odds-aura-grid">
              {CHEST_AURAS.map((aura) => {
                const isOwned = ownedSet.has(aura.id);
                const chestRates = CHESTS.map((chest) => {
                  const found = chestAuraOdds(chest).find(
                    (entry) => entry.id === aura.id,
                  );
                  return found
                    ? { name: chest.shortName, p: found.probability }
                    : null;
                }).filter(Boolean);
                return (
                  <article
                    key={aura.id}
                    className={`odds-aura-card${isOwned ? " is-owned" : ""}`}
                    data-odds-aura={aura.id}
                  >
                    <div className="odds-aura-stage">
                      <NumberBox
                        value="777777"
                        tier={aura.minTier}
                        aura={aura.id}
                        auraLayout="contained"
                        compact
                      />
                    </div>
                    <div className="odds-aura-info">
                      <div className="odds-aura-title">
                        <h3>{aura.name}</h3>
                        {isOwned ? (
                          <span className="odds-owned-badge">
                            <Check size={12} aria-hidden="true" /> Owned
                          </span>
                        ) : (
                          <span className="odds-min-badge">
                            {tierLabel(aura.minTier)}+
                          </span>
                        )}
                      </div>
                      <p>{aura.description}</p>
                      <div className="odds-aura-rates">
                        {chestRates.map((rate) => (
                          <span key={rate.name}>
                            {rate.name}: {formatPercent(rate.p)}
                          </span>
                        ))}
                        <span>Dup: +{formatEP(aura.duplicateEP)} EP</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Regular Shop aura pools</h2>
              <span>
                {ownedShopCount}/{SHOP_AURA_CATALOG.length} owned · Unowned
                auras are picked first
              </span>
            </div>
            <p className="odds-section-note">
              Retired and event-only auras never drop from regular chests.
            </p>
            <div className="odds-shop-pools">
              {Object.entries(SHOP_AURA_POOLS).map(([poolTier, ids]) => {
                const items = ids
                  .map((id) =>
                    SHOP_AURA_CATALOG.find((entry) => entry.id === id),
                  )
                  .filter(Boolean);
                return (
                  <article
                    key={poolTier}
                    className={`odds-pool-card is-tier-${poolTier}`}
                  >
                    <header className="odds-pool-head">
                      <h3>
                        <i style={{ backgroundColor: tierColor(poolTier) }} />
                        {tierLabel(poolTier)} pool
                      </h3>
                      <span>{items.length} auras</span>
                    </header>
                    <ul className="odds-pool-chips">
                      {items.map((aura) => {
                        const isOwned = ownedSet.has(aura.id);
                        return (
                          <li
                            key={aura.id}
                            className={`odds-pool-chip${isOwned ? " is-owned" : ""}`}
                          >
                            <span
                              className="odds-pool-swatch"
                              style={{
                                background: `linear-gradient(135deg, ${aura.swatch[0]}, ${aura.swatch[1]})`,
                              }}
                              aria-hidden="true"
                            />
                            <span>{aura.name}</span>
                            {isOwned && <Check size={11} aria-hidden="true" />}
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="odds-section">
            <div className="odds-section-head">
              <h2>
                Season {currentSeason.index} pass chests · {currentSeason.name}
              </h2>
              <span>
                Earned only in the Battle Pass · Replaced every season
              </span>
            </div>
            <p className="odds-section-note">
              Seasonal chests cannot be purchased with EP. Banked chests remain
              in your account until you open them, even after Rebirth or season
              end.
            </p>
            <ChestSummaryCards chests={seasonalChests} formatEP={formatEP} />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Number rarity matrix</h2>
              <span>Chance the 6-digit number lands in each tier</span>
            </div>
            <TierMatrix chests={seasonalChests} />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Season {currentSeason.index} aura drop rates</h2>
              <span>
                Current season pass auras only · Unlocks early or pays duplicate
                EP
              </span>
            </div>
            <div className="odds-aura-grid">
              {seasonalAuras.map((aura) => {
                const isOwned = ownedSet.has(aura.id);
                const chestRates = seasonalChests.map((chest) => {
                  const found = chestAuraOdds(chest).find(
                    (entry) => entry.id === aura.id,
                  );
                  return {
                    name: chest.shortName,
                    p: found?.probability ?? 0,
                  };
                });
                return (
                  <article
                    key={aura.id}
                    className={`odds-aura-card is-seasonal${isOwned ? " is-owned" : ""}`}
                  >
                    <div className="odds-aura-stage">
                      <NumberBox
                        value="777777"
                        tier={aura.minTier}
                        aura={aura.id}
                        auraLayout="contained"
                        compact
                      />
                    </div>
                    <div className="odds-aura-info">
                      <div className="odds-aura-title">
                        <h3>{aura.name}</h3>
                        {isOwned ? (
                          <span className="odds-owned-badge">
                            <Check size={12} aria-hidden="true" /> Owned
                          </span>
                        ) : (
                          <span className="odds-min-badge">
                            {aura.track === "free" ? "Free" : "Premium"} Lv.{" "}
                            {aura.level}
                          </span>
                        )}
                      </div>
                      <p>
                        Drops from {tierLabel(aura.minTier)} or higher numbers
                        inside Season {currentSeason.index} pass chests.
                      </p>
                      <div className="odds-aura-rates">
                        {chestRates.map((rate) => (
                          <span key={rate.name}>
                            {rate.name}: {formatPercent(rate.p)}
                          </span>
                        ))}
                        <span>Dup: +{formatEP(aura.duplicateEP)} EP</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {seasonalTable && (
            <section className="odds-section">
              <div className="odds-section-head">
                <h2>Season {currentSeason.index} reward table by rarity</h2>
                <span>Weights sum to 100% in every tier</span>
              </div>
              <RewardTierGrid
                tableMap={seasonalTable}
                formatEP={formatEP}
                markDataAttr={false}
              />
            </section>
          )}
        </>
      )}
    </section>
  );
}
