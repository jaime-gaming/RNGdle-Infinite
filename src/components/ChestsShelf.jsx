import React, { useState } from "react";
import { ChevronDown, Lock } from "lucide-react";
import {
  CHESTS,
  CHEST_AURAS,
  CHEST_SLOT_COUNT,
  chestOdds,
  tierLabel,
} from "../chests.js";
import { useFormatEP } from "../use-settings.jsx";
import ChestArt from "./ChestArt.jsx";
import "../chests.css";

function formatChance(probability) {
  const pct = probability * 100;
  if (pct >= 99.95) return "100%";
  if (pct >= 10) return `${pct.toFixed(1)}%`;
  return `${pct.toFixed(2)}%`;
}

export default function ChestsShelf({
  balance,
  owned = [],
  chestStats,
  busyId = null,
  hasProfile = false,
  onOpenChest,
  onRequestProfile,
}) {
  const formatEP = useFormatEP();
  const [expanded, setExpanded] = useState({});
  const ownedChestAuras = CHEST_AURAS.filter((aura) => owned.includes(aura.id));
  const totalOpened = chestStats?.opened ?? 0;

  return (
    <section
      className="shop-category shop-chests-shelf"
      id="shop-chests"
      aria-label="Chests"
    >
      <div className="chests-intro-strip">
        <p className="chests-intro-copy">
          Each chest opens immediately into a full-screen vault with{" "}
          <strong>{CHEST_SLOT_COUNT} clickable slots</strong>. Every slot draws
          a real number at or above the chest&apos;s rarity — numbers and rarity
          only, with no badges, skills, or companions applied.
        </p>
        <div className="chests-intro-stats">
          <span>
            <strong>{totalOpened.toLocaleString("en-US")}</strong> opened
          </span>
          <span>
            <strong>{ownedChestAuras.length}</strong> / {CHEST_AURAS.length}{" "}
            vault auras
          </span>
        </div>
      </div>

      <div className="chests-grid">
        {CHESTS.map((chest) => {
          const affordable = balance >= chest.price;
          const opening = busyId === chest.id;
          const locked = !hasProfile;
          const odds = chestOdds(chest);
          const isOpen = Boolean(expanded[chest.id]);
          const openedCount = chestStats?.byTier?.[chest.tier] ?? 0;
          const deficit = Math.max(0, chest.price - balance);

          return (
            <article
              key={chest.id}
              className={`chest-card chest-card-${chest.tier}${affordable && hasProfile ? " is-affordable" : ""}`}
              data-chest-id={chest.id}
              data-chest-tier={chest.tier}
            >
              <div className="chest-card-stage">
                <span className={`chest-tier-pill is-tier-${chest.tier}`}>
                  {chest.minTier === "godly"
                    ? "GODLY only"
                    : `${tierLabel(chest.minTier)}+`}
                </span>
                <ChestArt tier={chest.tier} size={118} />
                {openedCount > 0 && (
                  <span className="chest-card-count">
                    {openedCount.toLocaleString("en-US")} opened
                  </span>
                )}
              </div>

              <div className="chest-card-body">
                <div className="chest-card-head">
                  <h3>{chest.name}</h3>
                  <span className="chest-card-slots">
                    {CHEST_SLOT_COUNT} rolls
                  </span>
                </div>
                <p className="chest-card-desc">{chest.blurb}</p>

                <button
                  type="button"
                  className="chest-odds-toggle"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setExpanded((prev) => ({
                      ...prev,
                      [chest.id]: !prev[chest.id],
                    }))
                  }
                >
                  <span>Rarity odds</span>
                  <ChevronDown
                    size={15}
                    className={isOpen ? "is-rotated" : ""}
                  />
                </button>

                {isOpen && (
                  <dl className="chest-odds-list">
                    {odds.map((row) => (
                      <div
                        key={row.tier}
                        className={`chest-odds-row is-tier-${row.tier}`}
                      >
                        <dt>{tierLabel(row.tier)}</dt>
                        <dd>{formatChance(row.probability)}</dd>
                      </div>
                    ))}
                    <p className="chest-odds-footnote">
                      Rewards scale with each slot&apos;s rolled tier: EP, pass
                      BPEP (or EP off-season), banked boosts, unowned
                      companions, and permanent vault auras. Duplicate unlocks
                      convert to EP.
                    </p>
                  </dl>
                )}

                <div className="chest-card-actions">
                  {locked ? (
                    <button
                      type="button"
                      className="chest-buy-button is-secondary"
                      onClick={onRequestProfile}
                    >
                      <Lock size={15} />
                      Sign in or create profile
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="chest-buy-button"
                      disabled={!affordable || Boolean(busyId)}
                      onClick={() => onOpenChest(chest.id)}
                    >
                      {opening
                        ? "Unlocking vault…"
                        : `Open · ${formatEP(chest.price)} EP`}
                    </button>
                  )}
                  {hasProfile && !affordable && (
                    <span className="chest-deficit">
                      Need {formatEP(deficit)} more EP
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
