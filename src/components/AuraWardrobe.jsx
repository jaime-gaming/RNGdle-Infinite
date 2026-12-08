import React, { useMemo, useState } from "react";
import { Shirt, Check, ArrowRight, Sparkles, Repeat } from "lucide-react";
import { auraProducts, productById } from "../shop-data.js";
import { useMotionPreference } from "../use-settings.jsx";
import NumberBox from "./NumberBox";
import "../wardrobe.css";

// Sample rolls, one per rarity, so a preview reads as a real result.
const SAMPLE_ROLLS = {
  common: "245831",
  uncommon: "387264",
  rare: "529148",
  epic: "664925",
  anomaly: "718364",
  mythic: "852719",
  godly: "993399",
};

const TIERS = Object.keys(SAMPLE_ROLLS);

const FAMILY_LABELS = {
  celestial: "Celestial",
  element: "Elemental",
  machine: "Machine",
  void: "Void",
  randomness: "Randomness",
  "battle-pass": "Battle Pass",
  vault: "Vault",
  rngmas: "RNGmas",
  legacy: "Legacy",
  "black-friday": "Black Friday",
};

const familyLabel = (family) =>
  FAMILY_LABELS[family] ?? (family ? family.replace(/-/g, " ") : "Other");

// A single owned look on a sample roll. Clicking it selects; the selected one
// can be equipped, which is the only thing this panel ever changes.
function LookCard({ aura, tier, selected, equipped, busy, onSelect }) {
  return (
    <button
      type="button"
      className={`wardrobe-look ${selected ? "is-selected" : ""} ${equipped ? "is-equipped" : ""}`}
      aria-pressed={selected}
      aria-label={`Preview ${aura.name}`}
      onClick={() => onSelect(aura.id)}
    >
      <span className="wardrobe-look-art">
        <NumberBox
          value={SAMPLE_ROLLS[tier]}
          tier={tier}
          aura={aura.id}
          compact
        />
      </span>
      <span className="wardrobe-look-name">{aura.name}</span>
      <span className="wardrobe-look-meta">
        {equipped ? (
          <>
            <Check size={11} aria-hidden="true" /> Equipped
          </>
        ) : (
          familyLabel(aura.family)
        )}
      </span>
    </button>
  );
}

export default function AuraWardrobe({ progress, onAction, navigate, notify }) {
  const reducedMotion = useMotionPreference();
  const [tier, setTier] = useState("rare");
  const [selectedId, setSelectedId] = useState(null);
  const [pending, setPending] = useState("");
  const [replay, setReplay] = useState(0);

  const owned = progress.owned ?? [];
  const equipped = progress.equipped ?? "none";
  const ownedAuras = useMemo(
    () => auraProducts.filter((item) => owned.includes(item.id)),
    [owned],
  );
  const selected =
    ownedAuras.find((item) => item.id === selectedId) ??
    ownedAuras.find((item) => item.id === equipped) ??
    ownedAuras[0] ??
    null;
  const sample = SAMPLE_ROLLS[tier];
  const originalSelected = selectedId === "none";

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
                  ? "Original look restored. It is free and changes nothing else."
                  : `${productById.get(id)?.name ?? "Look"} equipped. It is free and changes nothing else.`,
            }
          : { kind: "error", text: result.message },
      );
    } finally {
      setPending("");
    }
  }

  if (!ownedAuras.length) {
    return (
      <div className="wardrobe wardrobe-empty">
        <Shirt size={22} aria-hidden="true" />
        <p>
          No looks yet. Auras you own from the shop, the pass or an event appear
          here, and nothing in this panel affects a roll.
        </p>
        <button
          type="button"
          className="secondary-button"
          onClick={() => navigate("shop")}
        >
          Browse the shop <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="wardrobe">
      <div className="wardrobe-stage">
        <div className="wardrobe-stage-art">
          <NumberBox
            key={`${selected?.id ?? "original"}-${tier}-${replay}`}
            value={sample}
            tier={tier}
            aura={originalSelected ? undefined : selected?.id}
            role="img"
            aria-label="Sample roll wearing the selected look"
          />
        </div>
        <div className="wardrobe-stage-copy">
          <span className="wardrobe-kicker">
            <Sparkles size={11} aria-hidden="true" /> PREVIEW
          </span>
          <h3>{originalSelected ? "Original look" : (selected?.name ?? "")}</h3>
          <p>
            A sample {tier} roll. Looks are cosmetic: they never change odds,
            scores, EP or cooldowns.
          </p>
          <div className="wardrobe-stage-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setReplay((value) => value + 1)}
              disabled={reducedMotion}
            >
              <Repeat size={13} aria-hidden="true" /> Replay
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={
                Boolean(pending) ||
                equipped === (originalSelected ? "none" : selected?.id)
              }
              onClick={() => equip(originalSelected ? "none" : selected.id)}
            >
              <Check size={13} aria-hidden="true" />
              {equipped === (originalSelected ? "none" : selected?.id)
                ? "Equipped"
                : "Equip this look"}
            </button>
          </div>
        </div>
      </div>

      <div
        className="wardrobe-tiers"
        role="group"
        aria-label="Sample roll rarity"
      >
        {TIERS.map((option) => (
          <button
            key={option}
            type="button"
            className={tier === option ? "is-on" : ""}
            aria-pressed={tier === option}
            onClick={() => setTier(option)}
          >
            {option}
          </button>
        ))}
      </div>

      <ul className="wardrobe-grid" aria-label="Your looks">
        <li>
          <button
            type="button"
            className={`wardrobe-look ${originalSelected ? "is-selected" : ""} ${equipped === "none" ? "is-equipped" : ""}`}
            aria-pressed={originalSelected}
            aria-label="Preview the original look"
            onClick={() => setSelectedId("none")}
          >
            <span className="wardrobe-look-art wardrobe-look-plain">
              <NumberBox value={sample} tier={tier} compact />
            </span>
            <span className="wardrobe-look-name">Original</span>
            <span className="wardrobe-look-meta">
              {equipped === "none" ? (
                <>
                  <Check size={11} aria-hidden="true" /> Equipped
                </>
              ) : (
                "No aura"
              )}
            </span>
          </button>
        </li>
        {ownedAuras.map((aura) => (
          <li key={aura.id}>
            <LookCard
              aura={aura}
              tier={tier}
              selected={selected?.id === aura.id && !originalSelected}
              equipped={equipped === aura.id}
              busy={Boolean(pending)}
              onSelect={setSelectedId}
            />
          </li>
        ))}
      </ul>

      <p className="wardrobe-note">
        Only looks you already own are listed. Anything you have not earned
        stays out of this panel, so nothing is spoiled.
      </p>
    </div>
  );
}
