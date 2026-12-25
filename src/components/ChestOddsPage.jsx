import React, { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { BATTLE_PASS_CURRENT_SEASON, passBoostById } from "../battle-pass.js";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_BPEP_FALLBACK_EP,
  CHEST_DIGIT_COUNT,
  CHEST_REWARD_TABLES,
  CHEST_REWARD_TIERS,
  CHEST_UPGRADE_CLICKS,
  REWARD_CATEGORIES,
  SEASONAL_CHEST_UPGRADE_CHANCES,
  SEASONAL_REWARD_TABLES,
  SHOP_AURA_CATALOG,
  SHOP_AURA_POOLS,
  chestAuraById,
  chestAuraOdds,
  chestById,
  chestRewardMix,
  expectedChestValue,
  rewardCategoryOf,
  rollChestDropTable,
  seasonAuraById,
  seasonAurasForSeason,
  seasonalChestsForSeason,
  seasonalUpgradableChestsForSeason,
  seasonalUpgradeDistribution,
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

function formatWeightPercent(pct) {
  return `${pct.toFixed(pct % 1 === 0 ? 0 : 1)}%`;
}

function rewardDescription(entry, formatEP) {
  if (entry.kind === "ep") {
    if (entry.variant === "cache") {
      return {
        title: `${formatEP(entry.min)} – ${formatEP(entry.max)} Jackpot EP`,
        note: `Bonus EP jackpot · ${formatEP(entry.step)} EP steps`,
      };
    }
    return {
      title: `${formatEP(entry.min)} – ${formatEP(entry.max)} EP`,
      note: `${formatEP(entry.step)} EP steps`,
    };
  }
  if (entry.kind === "bpep") {
    return {
      title: `${entry.min.toLocaleString("en-US")} – ${entry.max.toLocaleString("en-US")} BPEP`,
      note: `Off-season: ${CHEST_BPEP_FALLBACK_EP} EP each`,
    };
  }
  if (entry.kind === "boost") {
    const boost = passBoostById(entry.boostId);
    const qty = entry.charges === 1 ? "1 charge" : `${entry.charges} charges`;
    return {
      title: `${boost?.name ?? entry.boostId} · ${qty}`,
      note: boost ? `×${boost.mult} banked EP for ${boost.minutes}m` : "",
    };
  }
  if (entry.kind === "skip") {
    return {
      title: `${entry.count ?? 1} Task Skip`,
      note: `At cap (4): +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "chest") {
    const target = chestById.get(entry.chestId);
    return {
      title: target?.name ?? entry.chestId,
      note: "Banked free · kept across Rebirth",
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
      title: `${tierLabel(entry.poolTier)} Shop aura (${count})`,
      note: `All owned: +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "season-aura") {
    const aura = seasonAuraById.get(entry.auraId);
    return {
      title: `${aura?.name ?? entry.auraId}`,
      note: `Season pass aura · duplicate +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  if (entry.kind === "aura") {
    const aura = chestAuraById.get(entry.auraId);
    return {
      title: `${aura?.name ?? entry.auraId}`,
      note: `Vault aura · duplicate +${formatEP(entry.duplicateEP)} EP`,
    };
  }
  return { title: "Reward", note: "" };
}

function ChestSummaryCards({ chests, formatEP, selectedId, onSelectChest }) {
  return (
    <div className="odds-compare-grid">
      {chests.map((chest) => {
        const dist = tierDistributionForChest(chest);
        const mix = chestRewardMix(chest);
        const ev = expectedChestValue(chest);
        const topRow = dist.at(-1);
        const epShare = mix
          .filter((row) => row.id === "ep" || row.id === "cache")
          .reduce((sum, row) => sum + row.probability, 0);
        const isSelected = selectedId === chest.id;
        return (
          <article
            key={chest.id}
            className={`odds-chest-card is-tier-${chest.tier}${chest.seasonal ? " is-seasonal" : ""}${isSelected ? " is-selected" : ""}${onSelectChest ? " is-interactive" : ""}`}
            onClick={
              onSelectChest
                ? () => onSelectChest(isSelected ? null : chest.id)
                : undefined
            }
          >
            <div className="odds-chest-card-head">
              <ChestArt
                tier={chest.tier}
                seasonal={Boolean(chest.seasonal)}
                seasonNumber={chest.seasonNumber ?? 3}
                size={46}
              />
              <div className="odds-chest-heading">
                <h3>{chest.name}</h3>
                <span className="odds-chest-price">
                  {chest.seasonal
                    ? "Battle Pass only"
                    : `${formatEP(chest.price)} EP`}
                </span>
              </div>
              {onSelectChest && (
                <button
                  type="button"
                  className={`odds-focus-chip${isSelected ? " is-active" : ""}`}
                  aria-pressed={isSelected}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectChest(isSelected ? null : chest.id);
                  }}
                >
                  {isSelected ? "Inspecting" : "Inspect"}
                </button>
              )}
            </div>

            <dl className="odds-chest-specs">
              <div>
                <dt>Floor</dt>
                <dd>
                  {chest.upgradable
                    ? "Common → Epic"
                    : `${tierLabel(chest.minTier)}+`}
                </dd>
              </div>
              <div>
                <dt>Avg. value</dt>
                <dd>{formatEP(Math.round(ev.expectedEP))}</dd>
              </div>
              <div>
                <dt>{chest.seasonal ? "Ref. return" : "Return"}</dt>
                <dd>{(ev.ratio * 100).toFixed(1)}%</dd>
              </div>
            </dl>

            <div className="odds-bar-group">
              <div className="odds-bar-block">
                <div className="odds-bar-label">
                  <span>Number rarity</span>
                  <span>
                    {topRow
                      ? `${topRow.label} ${formatPercent(topRow.probability)}`
                      : ""}
                  </span>
                </div>
                <div
                  className="odds-stacked-bar"
                  role="img"
                  aria-label={dist
                    .map(
                      (row) => `${row.label} ${formatPercent(row.probability)}`,
                    )
                    .join(", ")}
                >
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
                  <span>EP {formatPercent(epShare)}</span>
                </div>
                <div
                  className="odds-stacked-bar"
                  role="img"
                  aria-label={mix
                    .map(
                      (row) => `${row.label} ${formatPercent(row.probability)}`,
                    )
                    .join(", ")}
                >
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
            </div>
          </article>
        );
      })}
    </div>
  );
}

function TierMatrix({ chests, focusChestId, onSelectChest }) {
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
      <table className="odds-table is-sticky-first">
        <thead>
          <tr>
            <th scope="col">Rarity</th>
            {chests.map((chest) => {
              const isFocus = focusChestId === chest.id;
              return (
                <th
                  key={chest.id}
                  scope="col"
                  className={`is-num${isFocus ? " is-focused-col" : ""}`}
                >
                  {onSelectChest ? (
                    <button
                      type="button"
                      className={`odds-col-btn${isFocus ? " is-active" : ""}`}
                      onClick={() => onSelectChest(isFocus ? null : chest.id)}
                    >
                      {chest.shortName}
                    </button>
                  ) : (
                    chest.shortName
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.tier}>
              <td>
                <span className="odds-tier-label">
                  <i style={{ backgroundColor: tierColor(row.tier) }} />
                  {row.label}
                </span>
              </td>
              {row.values.map((prob, idx) => {
                const isFocus = focusChestId === chests[idx].id;
                return (
                  <td
                    key={chests[idx].id}
                    className={`is-num${prob === 0 ? " is-zero" : ""}${isFocus ? " is-focused-col" : ""}`}
                  >
                    {prob === 0 ? (
                      "—"
                    ) : (
                      <div className="odds-cell-meter">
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
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RewardTierGrid({
  tableMap,
  formatEP,
  markDataAttr = true,
  focusChest = null,
}) {
  const categoryColor = useMemo(
    () => new Map(REWARD_CATEGORIES.map((item) => [item.id, item.color])),
    [],
  );
  const chestTierProb = useMemo(() => {
    if (!focusChest) return null;
    return new Map(
      tierDistributionForChest(focusChest).map((entry) => [
        entry.tier,
        entry.probability,
      ]),
    );
  }, [focusChest]);

  return (
    <div className="odds-tier-grid">
      {CHEST_REWARD_TIERS.map((tier) => {
        const entries = tableMap[tier] ?? [];
        const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
        const accent = tierColor(tier);
        const tierReachProb = chestTierProb
          ? (chestTierProb.get(tier) ?? 0)
          : null;
        const isLockedOut = tierReachProb !== null && tierReachProb <= 0;
        return (
          <article
            key={tier}
            className={`odds-tier-card is-tier-${tier}${isLockedOut ? " is-below-floor" : ""}`}
            style={{ "--tier-accent": accent }}
            data-odds-tier={markDataAttr ? tier : undefined}
          >
            <header className="odds-tier-head">
              <h3>
                <i style={{ backgroundColor: accent }} />
                {tierLabel(tier)}
              </h3>
              <span>
                {tierReachProb !== null
                  ? isLockedOut
                    ? `Below ${focusChest.shortName} floor`
                    : `${formatPercent(tierReachProb)} in ${focusChest.shortName}`
                  : `${entries.length} entries`}
              </span>
            </header>
            <ul className="odds-tier-list">
              {entries.map((entry, idx) => {
                const pct = total > 0 ? (entry.weight / total) * 100 : 0;
                const netProb =
                  tierReachProb !== null && total > 0
                    ? tierReachProb * (entry.weight / total)
                    : null;
                const copy = rewardDescription(entry, formatEP);
                const cat = rewardCategoryOf(entry);
                const color = categoryColor.get(cat) ?? accent;
                return (
                  <li key={idx} className="odds-tier-row">
                    <div className="odds-tier-row-top">
                      <span className="odds-tier-row-title">
                        <i
                          className="odds-cat-swatch"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span>{copy.title}</span>
                      </span>
                      <span className="odds-tier-row-pct">
                        {netProb !== null && !isLockedOut
                          ? formatPercent(netProb)
                          : formatWeightPercent(pct)}
                      </span>
                    </div>
                    <div className="odds-micro-bar" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.max(1.2, pct)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                    {(copy.note || (netProb !== null && !isLockedOut)) && (
                      <small className="odds-tier-row-note">
                        {netProb !== null && !isLockedOut
                          ? `${formatWeightPercent(pct)} table share${copy.note ? ` · ${copy.note}` : ""}`
                          : copy.note}
                      </small>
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
  const [focusChestId, setFocusChestId] = useState(null);
  const shopHref = pathForShelfFamily("shop", "chests");
  const currentSeason = BATTLE_PASS_CURRENT_SEASON;
  const seasonalChests = useMemo(
    () => [
      ...seasonalUpgradableChestsForSeason(currentSeason.id),
      ...seasonalChestsForSeason(currentSeason.id),
    ],
    [currentSeason.id],
  );
  const seasonalResolvedChests = useMemo(
    () => seasonalChestsForSeason(currentSeason.id),
    [currentSeason.id],
  );
  const upgradeDist = useMemo(() => seasonalUpgradeDistribution(), []);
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

  const scopeChests = tableScope === "shop" ? CHESTS : seasonalChests;
  const focusChest = useMemo(
    () => scopeChests.find((entry) => entry.id === focusChestId) ?? null,
    [scopeChests, focusChestId],
  );

  const handleScopeChange = (nextScope) => {
    setTableScope(nextScope);
    setFocusChestId(null);
  };

  const handleInspectSeasonalFromOverview = (chestId) => {
    setTableScope("season");
    setFocusChestId(chestId);
  };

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
          <ArrowLeft size={14} aria-hidden="true" /> Chests
        </a>
        <div
          className="odds-scope-switch"
          role="tablist"
          aria-label="Chest tables"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tableScope === "shop"}
            className={tableScope === "shop" ? "is-active" : ""}
            onClick={() => handleScopeChange("shop")}
          >
            Shop chests
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tableScope === "season"}
            className={tableScope === "season" ? "is-active" : ""}
            onClick={() => handleScopeChange("season")}
          >
            Season {currentSeason.index} pass
          </button>
        </div>
      </div>

      <header className="odds-header">
        <p className="eyebrow">DROP RATES</p>
        <h1>Chest odds &amp; rewards</h1>
        <p className="odds-lead">
          Each chest draws one number uniformly from 0 to 1,000,000 at or above
          its floor across {CHEST_DIGIT_COUNT} digit wheels. The number&apos;s
          rarity selects the table below and grants one reward. Badges, skills
          and companions do not apply.
        </p>
      </header>

      <div className="odds-keys" aria-label="Chart keys">
        <div className="odds-key-row">
          <span className="odds-key-label">Rarities</span>
          <div className="odds-key-items">
            {CHEST_REWARD_TIERS.map((tier) => (
              <span key={tier} className="odds-key-item">
                <i style={{ backgroundColor: tierColor(tier) }} />
                {tierLabel(tier)}
              </span>
            ))}
          </div>
        </div>
        <div className="odds-key-row">
          <span className="odds-key-label">Rewards</span>
          <div className="odds-key-items">
            {activeLegend.map((cat) => (
              <span key={cat.id} className="odds-key-item">
                <i style={{ backgroundColor: cat.color }} />
                {cat.label}
              </span>
            ))}
          </div>
        </div>
        <p className="odds-key-note">
          <strong>Jackpot EP</strong> is an instant bonus payout: a much larger
          lump sum of EP added straight to your balance than a standard EP roll
          for that rarity.
        </p>
      </div>

      {focusChest && (
        <div
          className="odds-inspector-banner"
          data-testid="odds-inspector-banner"
        >
          <div className="odds-inspector-copy">
            <strong>Inspecting {focusChest.name}</strong>
            <span>
              Reward tables below show exact drop chances per open for{" "}
              {focusChest.shortName} (
              {focusChest.upgradable
                ? "4-strike forge, Common → Epic"
                : `${tierLabel(focusChest.minTier)}+ floor`}
              ).
            </span>
          </div>
          <button
            type="button"
            className="secondary-button odds-inspector-clear"
            onClick={() => setFocusChestId(null)}
          >
            Show raw table weights
          </button>
        </div>
      )}

      {tableScope === "shop" ? (
        <>
          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Shop chests</h2>
              <span>
                {CHESTS.length} tiers · purchased with EP · click a chest to
                inspect drop chances
              </span>
            </div>
            <ChestSummaryCards
              chests={CHESTS}
              formatEP={formatEP}
              selectedId={focusChestId}
              onSelectChest={setFocusChestId}
            />
          </section>

          <section
            className="odds-section"
            data-testid="odds-seasonal-overview"
          >
            <div className="odds-section-head">
              <h2>
                Season {currentSeason.index} chests · {currentSeason.name}
              </h2>
              <span>
                Battle Pass &amp; overflow ·{" "}
                <button
                  type="button"
                  className="odds-inline-link"
                  onClick={() => handleScopeChange("season")}
                >
                  Full Season {currentSeason.index} reward tables &rarr;
                </button>
              </span>
            </div>
            <p className="odds-section-note">
              Every Battle Pass chest stop and post-Level-30 overflow chest
              grants an{" "}
              <strong>Upgradable Season {currentSeason.index} Chest</strong>{" "}
              with {CHEST_UPGRADE_CLICKS} strikes to forge Common &rarr; Rare (
              {Math.round(SEASONAL_CHEST_UPGRADE_CHANCES.commonToRare * 100)}
              %/strike) and Rare &rarr; Epic (
              {Math.round(SEASONAL_CHEST_UPGRADE_CHANCES.rareToEpic * 100)}
              %/strike), giving a{" "}
              <strong>{formatPercent(1 - upgradeDist.common)}</strong> chance to
              upgrade at least once. Click a chest to inspect its Season{" "}
              {currentSeason.index} tables.
            </p>
            <ChestSummaryCards
              chests={seasonalChests}
              formatEP={formatEP}
              selectedId={focusChestId}
              onSelectChest={handleInspectSeasonalFromOverview}
            />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Number rarity odds</h2>
              <span>Exact probability from the scoring table</span>
            </div>
            <TierMatrix
              chests={CHESTS}
              focusChestId={focusChestId}
              onSelectChest={setFocusChestId}
            />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Reward tables</h2>
              <span>
                {focusChest
                  ? `Drop chances per open in ${focusChest.name}`
                  : "By rolled number rarity"}
              </span>
            </div>
            <RewardTierGrid
              tableMap={CHEST_REWARD_TABLES}
              formatEP={formatEP}
              markDataAttr
              focusChest={focusChest}
            />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Vault auras</h2>
              <span>
                {ownedVaultCount} / {CHEST_AURAS.length} owned · permanent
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
                      <dl className="odds-aura-rates">
                        {chestRates.map((rate) => (
                          <div key={rate.name}>
                            <dt>{rate.name}</dt>
                            <dd>{formatPercent(rate.p)}</dd>
                          </div>
                        ))}
                        <div>
                          <dt>Duplicate</dt>
                          <dd>+{formatEP(aura.duplicateEP)}</dd>
                        </div>
                      </dl>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Shop aura pools</h2>
              <span>
                {ownedShopCount} / {SHOP_AURA_CATALOG.length} owned · unowned
                drawn first
              </span>
            </div>
            <p className="odds-section-note">
              Only permanent Shop auras are eligible. Retired and event-only
              auras do not drop here.
            </p>
            <div className="odds-shop-pools">
              {Object.entries(SHOP_AURA_POOLS).map(([poolTier, ids]) => {
                const items = ids
                  .map((id) =>
                    SHOP_AURA_CATALOG.find((entry) => entry.id === id),
                  )
                  .filter(Boolean);
                const ownedInPool = items.filter((aura) =>
                  ownedSet.has(aura.id),
                ).length;
                const unownedInPool = items.length - ownedInPool;
                const eachShare =
                  unownedInPool > 0
                    ? `${(100 / unownedInPool).toFixed(unownedInPool === 1 ? 0 : 1)}% ea.`
                    : "All owned";
                return (
                  <article
                    key={poolTier}
                    className={`odds-pool-card is-tier-${poolTier}`}
                    style={{ "--tier-accent": tierColor(poolTier) }}
                  >
                    <header className="odds-pool-head">
                      <h3>
                        <i style={{ backgroundColor: tierColor(poolTier) }} />
                        {tierLabel(poolTier)}
                      </h3>
                      <span>
                        {ownedInPool}/{items.length} · {eachShare}
                      </span>
                    </header>
                    <ul className="odds-pool-list">
                      {items.map((aura) => {
                        const isOwned = ownedSet.has(aura.id);
                        return (
                          <li
                            key={aura.id}
                            className={`odds-pool-item${isOwned ? " is-owned" : ""}`}
                          >
                            <span
                              className="odds-pool-swatch"
                              style={{
                                background: `linear-gradient(135deg, ${aura.swatch[0]}, ${aura.swatch[1]})`,
                              }}
                              aria-hidden="true"
                            />
                            <span className="odds-pool-name">{aura.name}</span>
                            {isOwned && (
                              <Check
                                size={12}
                                className="odds-pool-check"
                                aria-label="Owned"
                              />
                            )}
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
                Season {currentSeason.index} · {currentSeason.name}
              </h2>
              <span>Battle Pass only · not sold for EP</span>
            </div>
            <p className="odds-section-note">
              Pass chests rotate with each season. Banked chests stay on your
              account until opened, including across Rebirth. Click any chest to
              inspect its drop chances per open.
            </p>
            <ChestSummaryCards
              chests={seasonalChests}
              formatEP={formatEP}
              selectedId={focusChestId}
              onSelectChest={setFocusChestId}
            />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Number rarity odds</h2>
              <span>Exact probability from the scoring table</span>
            </div>
            <TierMatrix
              chests={seasonalChests}
              focusChestId={focusChestId}
              onSelectChest={setFocusChestId}
            />
          </section>

          <section className="odds-section">
            <div className="odds-section-head">
              <h2>Season {currentSeason.index} pass auras</h2>
              <span>Active season only · permanent</span>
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
                        Available from {tierLabel(aura.minTier)} or higher draws
                        in Season {currentSeason.index} pass chests.
                      </p>
                      <dl className="odds-aura-rates">
                        {chestRates.map((rate) => (
                          <div key={rate.name}>
                            <dt>{rate.name}</dt>
                            <dd>{formatPercent(rate.p)}</dd>
                          </div>
                        ))}
                        <div>
                          <dt>Duplicate</dt>
                          <dd>+{formatEP(aura.duplicateEP)}</dd>
                        </div>
                      </dl>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {seasonalTable && (
            <section className="odds-section">
              <div className="odds-section-head">
                <h2>Season {currentSeason.index} reward tables</h2>
                <span>
                  {focusChest
                    ? `Drop chances per open in ${focusChest.name}`
                    : "By rolled number rarity"}
                </span>
              </div>
              <RewardTierGrid
                tableMap={seasonalTable}
                formatEP={formatEP}
                markDataAttr={false}
                focusChest={focusChest}
              />
            </section>
          )}
        </>
      )}

      <section className="odds-section">
        <div className="odds-section-head">
          <h2>Online roll chest drops</h2>
          <span>Banked free · offline rolls excluded</span>
        </div>
        <div className="odds-table-wrap">
          <table className="odds-table">
            <thead>
              <tr>
                <th scope="col">Chest</th>
                <th scope="col">Pool</th>
                <th scope="col">Chance / roll</th>
                <th scope="col">Approx. rate</th>
              </tr>
            </thead>
            <tbody>
              {rollChestDropTable({
                seasonId: currentSeason.id,
                passActive: true,
              }).map((row) => {
                const chest = chestById.get(row.chestId);
                if (!chest) return null;
                const oneIn = Math.round(1 / row.chance);
                return (
                  <tr key={row.chestId}>
                    <td>
                      <span
                        className={`odds-table-chest is-tier-${chest.tier}${chest.seasonal ? " is-seasonal" : ""}`}
                      >
                        <ChestArt
                          tier={chest.tier}
                          seasonal={Boolean(chest.seasonal)}
                          seasonNumber={
                            chest.seasonNumber ?? currentSeason.index
                          }
                          size={22}
                        />
                        <span style={{ color: tierColor(chest.tier) }}>
                          {chest.name}
                        </span>
                      </span>
                    </td>
                    <td>
                      {row.seasonal
                        ? `Active Season ${currentSeason.index} only`
                        : "Always (online)"}
                    </td>
                    <td className="odds-mono">{formatPercent(row.chance)}</td>
                    <td className="odds-mono">
                      1 in {oneIn.toLocaleString("en-US")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="odds-section" aria-labelledby="odds-upgrades-title">
        <div className="odds-section-head">
          <h2 id="odds-upgrades-title">
            Season {currentSeason.index} Chest forge odds
          </h2>
          <span>{CHEST_UPGRADE_CLICKS} strikes · Common to Epic</span>
        </div>
        <div className="odds-summary-grid">
          <article className="odds-summary-card">
            <h3>
              Upgradable Season {currentSeason.index} Chest (
              {CHEST_UPGRADE_CLICKS} strikes)
            </h3>
            <p className="odds-muted">
              Every Battle Pass chest stop and every post-Level-30 overflow
              chest awards an{" "}
              <strong>Upgradable Season {currentSeason.index} Chest</strong>.
              Claiming or opening one gives{" "}
              <strong>{CHEST_UPGRADE_CLICKS}</strong> strikes that upgrade the
              chest&apos;s rarity floor before drawing your number: Common
              &rarr; Rare{" "}
              <strong>
                {Math.round(SEASONAL_CHEST_UPGRADE_CHANCES.commonToRare * 100)}%
              </strong>
              /strike, Rare &rarr; Epic{" "}
              <strong>
                {Math.round(SEASONAL_CHEST_UPGRADE_CHANCES.rareToEpic * 100)}%
              </strong>
              /strike ({formatPercent(1 - upgradeDist.common)} chance to upgrade
              at least once).
            </p>
            <div className="odds-table-wrap">
              <table className="odds-table" data-testid="odds-upgrade-table">
                <thead>
                  <tr>
                    <th scope="col">Final forged chest</th>
                    <th scope="col" className="is-num">
                      4-strike chance
                    </th>
                    <th scope="col" className="is-num">
                      Rarity floor
                    </th>
                    <th scope="col" className="is-num">
                      Avg. value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {seasonalResolvedChests.map((chest) => {
                    const p = upgradeDist[chest.tier] ?? 0;
                    const ev = expectedChestValue(chest);
                    return (
                      <tr key={chest.id}>
                        <td>
                          <span className="odds-tier-label">
                            <i
                              style={{ backgroundColor: tierColor(chest.tier) }}
                            />
                            {chest.name}
                          </span>
                        </td>
                        <td className="is-num odds-mono">{formatPercent(p)}</td>
                        <td className="is-num">{tierLabel(chest.minTier)}+</td>
                        <td className="is-num odds-mono">
                          {formatEP(Math.round(ev.expectedEP))} EP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </section>
    </section>
  );
}
