import React, { useMemo, useState } from "react";
import {
  Shirt,
  Check,
  ArrowRight,
  Search,
  Sparkles,
  Lock,
  Eye,
} from "lucide-react";
import { auraProducts, productById } from "../shop-data.js";
import { useFormatEP } from "../use-settings.jsx";
import NumberBox from "./NumberBox";
import "../wardrobe.css";

const TIERS = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
];

const FAMILY_LABELS = {
  celestial: "Celestial",
  element: "Elemental",
  machine: "Machine",
  void: "Void",
  randomness: "Randomness",
  "battle-pass": "Battle Pass",
  rngmas: "RNGmas",
  legacy: "Legacy",
  "black-friday": "Black Friday",
};

const familyLabel = (family) =>
  FAMILY_LABELS[family] ?? (family ? family.replace(/-/g, " ") : "Other");

const SORTS = [
  ["equipped", "Equipped first"],
  ["name", "Name A–Z"],
  ["family", "Collection"],
  ["price", "Most expensive"],
];

export default function AuraWardrobe({ progress, onAction, navigate, notify }) {
  const formatEP = useFormatEP();
  const [previewTier, setPreviewTier] = useState("rare");
  const [collection, setCollection] = useState("all");
  const [sort, setSort] = useState("equipped");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState("");
  const [showMissing, setShowMissing] = useState(false);

  const owned = progress.owned ?? [];
  const equipped = progress.equipped ?? "none";
  const ownedAuras = useMemo(
    () => auraProducts.filter((item) => owned.includes(item.id)),
    [owned],
  );
  const lockedAuras = useMemo(
    () => auraProducts.filter((item) => !owned.includes(item.id)),
    [owned],
  );

  // Only families the player can actually use become filters, so an empty
  // collection never shows a dead tab.
  const families = useMemo(() => {
    const seen = new Map();
    for (const aura of ownedAuras)
      seen.set(
        aura.family ?? "other",
        (seen.get(aura.family ?? "other") ?? 0) + 1,
      );
    return [...seen.entries()].sort((a, b) => b[1] - a[1]);
  }, [ownedAuras]);

  const search = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const list = (showMissing ? auraProducts : ownedAuras).filter(
      (item) =>
        (collection === "all" || (item.family ?? "other") === collection) &&
        (!search ||
          item.name.toLowerCase().includes(search) ||
          familyLabel(item.family).toLowerCase().includes(search)),
    );
    const sorted = [...list];
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "family")
      sorted.sort(
        (a, b) =>
          familyLabel(a.family).localeCompare(familyLabel(b.family)) ||
          a.name.localeCompare(b.name),
      );
    else if (sort === "price")
      sorted.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    else {
      // Equipped first, then the order the collections were bought in.
      sorted.sort((a, b) => {
        if (a.id === equipped) return -1;
        if (b.id === equipped) return 1;
        return 0;
      });
    }
    return sorted;
  }, [
    auraProducts,
    ownedAuras,
    showMissing,
    collection,
    search,
    sort,
    equipped,
  ]);

  const equippedName =
    equipped === "none"
      ? "Original"
      : (productById.get(equipped)?.name ?? "Original");
  const equippedFamily = productById.get(equipped)?.family;

  async function equip(id) {
    if (pending || equipped === id) return;
    setPending(id);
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
      setPending("");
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
        <div className="wardrobe-feature-copy">
          <span className="wardrobe-kicker">
            <Sparkles size={11} aria-hidden="true" /> CURRENT LOOK
          </span>
          <h3>{equippedName}</h3>
          <p>
            {equippedFamily
              ? `${familyLabel(equippedFamily)} collection · `
              : ""}
            Cosmetic only. Switching is free and never changes a roll.
          </p>
          <div className="wardrobe-feature-stats">
            <span>
              <strong>{ownedAuras.length}</strong> of {auraProducts.length}{" "}
              owned
            </span>
            <span>
              Previewing <strong>{previewTier.toUpperCase()}</strong>
            </span>
          </div>
        </div>
      </section>

      <div className="wardrobe-toolbar">
        <label className="wardrobe-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search auras or collections"
            aria-label="Search auras"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="wardrobe-control">
          <span>Preview rarity</span>
          <select
            aria-label="Wardrobe preview rarity"
            value={previewTier}
            onChange={(event) => setPreviewTier(event.target.value)}
          >
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="wardrobe-control">
          <span>Sort by</span>
          <select
            aria-label="Sort auras"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            {SORTS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {ownedAuras.length ? (
        <>
          <div
            className="wardrobe-collections"
            role="group"
            aria-label="Aura collections"
          >
            <button
              type="button"
              aria-pressed={collection === "all"}
              onClick={() => setCollection("all")}
            >
              All <b>{ownedAuras.length}</b>
            </button>
            {families.map(([family, count]) => (
              <button
                key={family}
                type="button"
                aria-pressed={collection === family}
                onClick={() => setCollection(family)}
              >
                {familyLabel(family)} <b>{count}</b>
              </button>
            ))}
          </div>

          <ul className="wardrobe-grid">
            <li>
              <button
                type="button"
                className={`wardrobe-slot ${equipped === "none" ? "is-equipped" : ""}`}
                aria-pressed={equipped === "none"}
                disabled={Boolean(pending)}
                onClick={() => equip("none")}
              >
                <span className="wardrobe-slot-art">
                  <NumberBox value="??????" tier={previewTier} compact />
                </span>
                <span className="wardrobe-name">
                  Original
                  {equipped === "none" && (
                    <Check size={13} aria-hidden="true" />
                  )}
                </span>
                <small className="wardrobe-slot-state">No aura</small>
              </button>
            </li>
            {shown.map((item) => {
              const isEquipped = equipped === item.id;
              const isOwned = owned.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`wardrobe-slot ${isEquipped ? "is-equipped" : ""} ${isOwned ? "" : "is-locked"}`}
                    aria-pressed={isEquipped}
                    disabled={Boolean(pending) || !isOwned}
                    onClick={() => equip(item.id)}
                  >
                    <span className="wardrobe-slot-art">
                      <NumberBox
                        value="??????"
                        tier={previewTier}
                        aura={item.id}
                        compact
                      />
                    </span>
                    <span className="wardrobe-name">
                      {item.name}
                      {isEquipped && <Check size={13} aria-hidden="true" />}
                    </span>
                    <small className="wardrobe-slot-state">
                      {isEquipped
                        ? "Equipped"
                        : isOwned
                          ? familyLabel(item.family)
                          : "Not owned"}
                    </small>
                    {!isOwned && (
                      <span className="wardrobe-slot-tag">
                        <Lock size={10} aria-hidden="true" />
                        {item.price ? formatEP(item.price) : "Event reward"}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {shown.length === 0 && (
            <p className="wardrobe-no-results">
              No auras match this search. Clear it to see the whole wardrobe.
            </p>
          )}

          <div className="wardrobe-footer">
            <button
              type="button"
              className="wardrobe-toggle"
              aria-pressed={showMissing}
              onClick={() => setShowMissing((value) => !value)}
            >
              <Eye size={14} aria-hidden="true" />
              {showMissing
                ? "Showing the full catalogue"
                : `Show the ${lockedAuras.length} not owned`}
            </button>
            <button
              type="button"
              className="wardrobe-toggle"
              onClick={() => navigate("shop")}
            >
              Get more auras <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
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
