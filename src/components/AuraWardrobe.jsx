import React, { useState } from "react";
import { Shirt, Check, ArrowRight } from "lucide-react";
import { auraProducts, productById } from "../shop-data.js";
import NumberBox from "./NumberBox";
import "../wardrobe.css";

const tiers = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
];

export default function AuraWardrobe({ progress, onAction, navigate, notify }) {
  const [previewTier, setPreviewTier] = useState("rare");
  const [collection, setCollection] = useState("all");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(false);
  const auras = auraProducts.filter((item) => progress.owned.includes(item.id));
  const hasSpecial = auras.some((item) => item.eventOnly);
  const visibleCollection =
    collection === "legacy" && !hasSpecial ? "all" : collection;
  const shownAuras = auras.filter(
    (item) =>
      (visibleCollection === "all" ||
        (visibleCollection === "legacy" ? item.eventOnly : !item.eventOnly)) &&
      item.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const equipped = progress.equipped ?? "none";
  const total = auraProducts.filter(
    (item) => !item.eventOnly || progress.owned.includes(item.id),
  ).length;

  async function equip(id) {
    if (pending || equipped === id) return;
    setPending(true);
    try {
      const result = await onAction({ type: "equip", id });
      notify?.(
        result.ok
          ? {
              kind: "done",
              text:
                id === "none"
                  ? "Original appearance restored. No EP spent."
                  : `${productById.get(id).name} equipped. No EP spent.`,
            }
          : { kind: "error", text: result.message },
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="wardrobe">
      <section
        className="wardrobe-feature"
        aria-label="Currently equipped aura"
      >
        <div className="wardrobe-feature-preview">
          <NumberBox
            value="123456"
            tier={previewTier}
            aura={equipped === "none" ? undefined : equipped}
            compact
          />
        </div>
        <div>
          <span className="wardrobe-kicker">CURRENT LOOK</span>
          <h3>{productById.get(equipped)?.name ?? "Original"}</h3>
          <p>
            Auras are cosmetic. Switching is free and never changes your rolls.
          </p>
        </div>
      </section>
      <div className="wardrobe-head">
        <p className="wardrobe-count">
          <strong>
            {auras.length} / {total}
          </strong>{" "}
          auras owned
        </p>
        <label className="wardrobe-tier">
          Preview rarity
          <select
            aria-label="Wardrobe preview rarity"
            value={previewTier}
            onChange={(e) => setPreviewTier(e.target.value)}
          >
            {tiers.map((tier) => (
              <option key={tier} value={tier}>
                {tier.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </div>
      {auras.length ? (
        <>
          <label className="wardrobe-search">
            Search your collection
            <input
              type="search"
              placeholder="Search auras"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div
            className="wardrobe-collections"
            role="group"
            aria-label="Aura collections"
          >
            {[
              ["all", "All"],
              ["regular", "Regular"],

              ...(hasSpecial ? [["legacy", "Special & Limiteds"]] : []),
            ].map(([id, label]) => (
              <button
                key={id}
                aria-pressed={visibleCollection === id}
                onClick={() => setCollection(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {visibleCollection === "legacy" && (
            <h3 className="wardrobe-collection-title">
              {shownAuras.length
                ? "Special & Limiteds collection"
                : "No special or limited auras in this save"}
            </h3>
          )}
          {!shownAuras.length && (
            <p className="wardrobe-no-results">No auras match this filter.</p>
          )}
          <ul className="wardrobe-grid">
            <li>
              <button
                type="button"
                className={`wardrobe-slot ${equipped === "none" ? "is-equipped" : ""}`}
                aria-pressed={equipped === "none"}
                disabled={pending}
                onClick={() => equip("none")}
              >
                <NumberBox value="??????" tier={previewTier} compact />
                <span className="wardrobe-name">
                  Original
                  {equipped === "none" && (
                    <Check size={13} aria-hidden="true" />
                  )}
                </span>
              </button>
            </li>
            {shownAuras.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`wardrobe-slot ${equipped === item.id ? "is-equipped" : ""}`}
                  aria-pressed={equipped === item.id}
                  disabled={pending}
                  onClick={() => equip(item.id)}
                >
                  <NumberBox
                    value="??????"
                    tier={previewTier}
                    aura={item.id}
                    compact
                  />
                  <span className="wardrobe-name">
                    {item.name}
                    {equipped === item.id && (
                      <Check size={13} aria-hidden="true" />
                    )}
                  </span>
                  <small className="wardrobe-slot-state">
                    {equipped === item.id
                      ? "Equipped"
                      : item.eventOnly
                        ? "Limited · Equip"
                        : "Equip"}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="wardrobe-empty">
          <Shirt size={22} aria-hidden="true" />
          <p>
            You do not own any auras yet. They are cosmetic only and never
            change a score.
          </p>
          <button className="secondary-button" onClick={() => navigate("shop")}>
            Browse auras <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
