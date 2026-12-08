import React from "react";
import { ArrowUpRight, Coins, Lock } from "lucide-react";
import {
  CHESTS,
  CHEST_AURAS,
  SEASONAL_CHESTS,
  bankedChestCount,
  chestReachableAuras,
  pitySummaryForPool,
  tierLabel,
  totalBankedChests,
} from "../chests.js";
import { pathForShelfFamily } from "../router.js";
import { useFormatEP } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import { ChestMark } from "./game-icons.jsx";
import "../chests.css";

export default function ChestsShelf({
  balance,
  owned = [],
  chestStats,
  busyId = null,
  hasProfile = false,
  onOpenChest,
  onOpenOdds,
  onRequestProfile,
}) {
  const formatEP = useFormatEP();
  const ownedChestAuras = CHEST_AURAS.filter((aura) => owned.includes(aura.id));
  const totalOpened = chestStats?.opened ?? 0;
  const totalBanked = totalBankedChests(chestStats);
  const bankedSeasonal = SEASONAL_CHESTS.filter(
    (chest) => bankedChestCount(chestStats, chest.id) > 0,
  );
  const shopPity = pitySummaryForPool(chestStats, "shop");
  const seasonalPity = pitySummaryForPool(chestStats, "seasonal");
  const oddsHref = pathForShelfFamily("shop", "chests", "odds");

  return (
    <section
      className="shop-category shop-chests-shelf"
      id="shop-chests"
      tabIndex={-1}
      aria-label="Rarity chests"
    >
      <div className="shop-section-heading">
        <div>
          <h2>
            <ChestMark size={17} /> Chests
          </h2>
          <p>
            Spin six single digits on the chest to draw one number at or above
            its minimum rarity. Only number and rarity count; badges, skills and
            companions do not apply.
          </p>
        </div>
        <div className="chest-heading-actions">
          <span className="chest-heading-meta">
            {totalOpened.toLocaleString("en-US")} opened
            {totalBanked > 0
              ? ` · ${totalBanked.toLocaleString("en-US")} free`
              : ""}
            {` · ${ownedChestAuras.length}/${CHEST_AURAS.length} auras`}
          </span>
          <a
            href={oddsHref}
            className="secondary-button chest-odds-link"
            onClick={(event) => {
              if (
                !onOpenOdds ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey
              )
                return;
              event.preventDefault();
              onOpenOdds();
            }}
          >
            Odds &amp; rewards <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="chest-pity-strip" aria-label="Chest pity counters">
        <div
          className={`chest-pity-card ${shopPity.specialReady || shopPity.auraReady ? "is-ready" : ""}`}
        >
          <div className="chest-pity-row">
            <strong>Shop pity</strong>
            <span>
              Non-EP {shopPity.special}/{shopPity.specialMax}
              {shopPity.specialReady ? " · Next!" : ""} &middot; Aura{" "}
              {shopPity.aura}/{shopPity.auraMax}
              {shopPity.auraReady
                ? " · Ready!"
                : shopPity.auraSoft
                  ? " · Boosted"
                  : ""}
            </span>
          </div>
          <div className="chest-pity-bars" aria-hidden="true">
            <span
              className="chest-pity-fill is-special"
              style={{
                width: `${Math.min(100, (shopPity.special / shopPity.specialMax) * 100)}%`,
              }}
            />
            <span
              className="chest-pity-fill is-aura"
              style={{
                width: `${Math.min(100, (shopPity.aura / shopPity.auraMax) * 100)}%`,
              }}
            />
          </div>
        </div>
        <div
          className={`chest-pity-card is-seasonal ${seasonalPity.specialReady || seasonalPity.auraReady ? "is-ready" : ""}`}
        >
          <div className="chest-pity-row">
            <strong>Seasonal pity</strong>
            <span>
              Non-EP {seasonalPity.special}/{seasonalPity.specialMax}
              {seasonalPity.specialReady ? " · Next!" : ""} &middot; Aura{" "}
              {seasonalPity.aura}/{seasonalPity.auraMax}
              {seasonalPity.auraReady
                ? " · Ready!"
                : seasonalPity.auraSoft
                  ? " · Boosted"
                  : ""}
            </span>
          </div>
          <div className="chest-pity-bars" aria-hidden="true">
            <span
              className="chest-pity-fill is-special"
              style={{
                width: `${Math.min(100, (seasonalPity.special / seasonalPity.specialMax) * 100)}%`,
              }}
            />
            <span
              className="chest-pity-fill is-aura"
              style={{
                width: `${Math.min(100, (seasonalPity.aura / seasonalPity.auraMax) * 100)}%`,
              }}
            />
          </div>
        </div>
      </div>

      {bankedSeasonal.length > 0 && (
        <div
          className="chest-seasonal-banked"
          aria-label="Banked Battle Pass chests"
        >
          <div className="chest-seasonal-banked-head">
            <h3>Pass chests ready to open</h3>
            <span>Earned in the Battle Pass · not sold in the Shop</span>
          </div>
          <div className="chest-seasonal-banked-row">
            {bankedSeasonal.map((chest) => {
              const count = bankedChestCount(chestStats, chest.id);
              const busy = busyId === chest.id;
              return (
                <div
                  key={chest.id}
                  className={`chest-seasonal-pill is-tier-${chest.tier}`}
                >
                  <ChestArt
                    tier={chest.tier}
                    seasonal
                    seasonNumber={chest.seasonNumber}
                    size={46}
                  />
                  <div className="chest-seasonal-pill-copy">
                    <strong>{chest.name}</strong>
                    <small>
                      Min. {tierLabel(chest.minTier)} ·{" "}
                      {count.toLocaleString("en-US")} ready
                    </small>
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    disabled={Boolean(busyId) || !hasProfile}
                    onClick={() => onOpenChest(chest.id, { useBanked: true })}
                  >
                    {busy ? "Preparing…" : "Open"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="shop-grid shop-grid-rows">
        {CHESTS.map((chest) => {
          const affordable = balance >= chest.price;
          const freeCount = bankedChestCount(chestStats, chest.id);
          const busy = busyId === chest.id;
          const anyBusy = Boolean(busyId);
          const openedCount = chestStats?.byTier?.[chest.tier] ?? 0;
          const missing = Math.max(0, chest.price - balance);
          const auras = chestReachableAuras(chest);
          const ownedReachable = auras.filter((entry) =>
            owned.includes(entry.id),
          ).length;

          return (
            <article
              key={chest.id}
              className={`shop-card shop-card-chest is-tier-${chest.tier}${freeCount > 0 ? " has-free" : ""}`}
              data-chest-id={chest.id}
              data-chest-tier={chest.tier}
            >
              <div className="shop-preview shop-preview-chest">
                <ChestArt tier={chest.tier} size={74} />
              </div>

              <div className="shop-card-body">
                <div className="shop-item-title">
                  <h3>{chest.name}</h3>
                  {freeCount > 0 ? (
                    <span className="shop-state is-equipped">
                      {freeCount.toLocaleString("en-US")} free
                    </span>
                  ) : openedCount > 0 ? (
                    <span className="shop-state">
                      {openedCount.toLocaleString("en-US")} opened
                    </span>
                  ) : null}
                </div>

                <p className="shop-card-desc">{chest.blurb}</p>

                <p className="shop-skill-effect">
                  <span className="shop-effect-chip">
                    Min. {tierLabel(chest.minTier)}
                  </span>
                  {auras.length > 0 && (
                    <span className="shop-effect-chip">
                      {ownedReachable}/{auras.length}{" "}
                      {auras.length === 1 ? "aura" : "auras"}
                    </span>
                  )}
                  {freeCount > 0 && openedCount > 0 && (
                    <span className="shop-effect-chip">
                      {openedCount.toLocaleString("en-US")} opened
                    </span>
                  )}
                </p>

                {!hasProfile && (
                  <div className="shop-card-tags">
                    <span className="shop-tag is-locked">Needs a profile</span>
                  </div>
                )}

                <div className="shop-price">
                  <Coins size={15} />
                  {freeCount > 0
                    ? `Free (${formatEP(chest.price)} EP extra)`
                    : `${formatEP(chest.price)} EP`}
                </div>

                {!hasProfile ? (
                  <button
                    type="button"
                    className="secondary-button chest-buy-button"
                    onClick={onRequestProfile}
                  >
                    <Lock size={14} aria-hidden="true" />
                    Name a profile to open
                  </button>
                ) : freeCount > 0 ? (
                  <div className="chest-card-button-group">
                    <button
                      type="button"
                      className="primary-button chest-buy-button"
                      disabled={anyBusy}
                      onClick={() => onOpenChest(chest.id, { useBanked: true })}
                    >
                      {busy ? "Preparing chest…" : "Open free chest"}
                    </button>
                    <button
                      type="button"
                      className="secondary-button chest-buy-extra"
                      disabled={!affordable || anyBusy}
                      onClick={() => onOpenChest(chest.id)}
                    >
                      Buy for {formatEP(chest.price)} EP
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="primary-button chest-buy-button"
                    disabled={!affordable || anyBusy}
                    onClick={() => onOpenChest(chest.id)}
                  >
                    {busy
                      ? "Preparing chest…"
                      : `Open for ${formatEP(chest.price)} EP`}
                  </button>
                )}

                {hasProfile && !affordable && freeCount === 0 ? (
                  <small className="shop-item-note">
                    {formatEP(missing)} more EP needed
                  </small>
                ) : !hasProfile ? (
                  <small className="shop-item-note">
                    Needs a saved game profile.
                  </small>
                ) : freeCount > 0 ? (
                  <small className="shop-item-note">
                    Free chests stay banked across Rebirth.
                  </small>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
