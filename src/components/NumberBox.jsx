import { WINTER_EXCLUSIVES } from "../rngmas.js";
import React from "react";
import "../number-box.css";
import "../number-box-palettes.css";
import "../rngween-auras.css";
import "../rngmas-auras.css";
import "../vault-auras.css";
import RngweenAura from "./RngweenAura.jsx";
import RngmasAura from "./RngmasAura.jsx";
import VaultAura from "./VaultAura.jsx";
import { productById } from "../shop-data.js";

const tiers = new Set([
  "neutral",
  "trash",
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
]);
const winterExclusiveIds = new Set(WINTER_EXCLUSIVES.map((item) => item.id));
const cosmetics = new Set([
  ...winterExclusiveIds,
  "starfall",
  "aurora",
  "orbit",
  "frostglass",
  "emberwake",
  "eclipse",
  "prism",
  "tidepool",
  "verdant",
  "circuit",
  "obsidian",
  "singularity",
  "nebula",
  "solstice",
  "lumen",
  "glitch",
  "monolith",
  "chrono",
  "halcyon",
  "downpour",
  "blueprint",
  "inkblot",
  "static",
  "bitstorm",
  "scramble",
  "hexdump",
  "jack-o-glow",
  "phantom-veil",
  "witchfire",
  "blood-moon",
  "hexbound",
  "hollow-lantern",
  "blackout-2026",
  "rngmas-frost",
  "rngmas-ember",
  "rngmas-hollow",
  "rngmas-golem",
  "rngmas-newyear",
  "rngmas-gingerbread",
  "rngmas-star",
  "rngmas-golden-ticket",
  "pass-zero-mark",
  "pass-silver-thread",
  "pass-snowglobe",
  "pass-carillon",
  "pass-polar-crown",
  "pass-signal",
  "pass-prism",
  "pass-firstlight",
  "chest-brass",
  "chest-sapphire",
  "chest-amethyst",
  "chest-sunfire",
  "chest-sovereign",
]);

const stars = [
  [8, 20, 8],
  [85, 17, 11],
  [22, 78, 6],
  [92, 68, 7],
  [66, 85, 9],
  [42, 12, 5],
];

const godlyStars = (() => {
  let seed = 1234;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 10 }, () => [
    6 + 88 * random(),
    8 + 84 * random(),
    5 + 9 * random(),
  ]);
})();

export default function NumberBox({
  as: Tag = "div",
  value,
  children,
  tier = "neutral",
  aura = "none",
  compact = false,
  auraLayout = "full",
  dejaVu = false,
  className = "",
  style,
  ...props
}) {
  const rarity = tiers.has(tier) ? tier : "neutral";
  const cosmetic = cosmetics.has(aura) ? aura : "none";
  const shimmer = !["neutral", "trash", "common"].includes(rarity);
  const length = String(value ?? "??????").length;
  const fontSize = compact
    ? 24
    : length <= 3
      ? 72
      : length === 4
        ? 60
        : length === 5
          ? 48
          : 36;
  const swatch = cosmetic !== "none" ? productById.get(cosmetic)?.swatch : null;
  return (
    <Tag
      {...props}
      className={`number-box ${rarity === "godly" ? "tier-godly" : ""} ${compact ? "number-box-compact" : ""} ${className}`}
      data-tier={rarity}
      data-cosmetic={cosmetic}
      data-winter-exclusive={winterExclusiveIds.has(cosmetic) || undefined}
      data-deja-vu={dejaVu || undefined}
      data-aura-layout={auraLayout === "contained" ? "contained" : undefined}
      style={{
        "--box-font": `${fontSize}px`,

        ...(swatch && { "--aura-a": swatch[0], "--aura-b": swatch[1] }),
        ...style,
      }}
    >
      <span className="box-gloss" aria-hidden="true" />
      {shimmer && <span className="box-shimmer" aria-hidden="true" />}
      {cosmetic !== "none" && (
        <span className="box-cosmetic" aria-hidden="true">
          <span className="box-finish" />
          <RngweenAura aura={cosmetic} />
          <RngmasAura aura={cosmetic} />
          <VaultAura aura={cosmetic} />
          <span className="box-halo" />
          <span className="box-ornament">
            <span className="aura-trace" />
          </span>
          <span className="box-ribbon" />
          <span className="box-comet" />
          <span className="box-particles">
            {stars.map(([x, y, size], i) => (
              <i
                key={i}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: size,
                  height: size,
                  animationDelay: `-${i * 0.63}s`,
                }}
              />
            ))}
          </span>
        </span>
      )}
      {dejaVu && (
        <span className="deja-vu-particles" aria-hidden="true">
          {godlyStars.map(([x, y, size], i) => (
            <i
              key={i}
              style={{
                left: `${(x * 7 + 11) % 92}%`,
                top: `${(y * 5 + 7) % 88}%`,
                width: size,
                height: size,
                animationDelay: `-${i * 0.37}s`,
              }}
            />
          ))}
        </span>
      )}
      {rarity === "godly" && (
        <span className="godly-particles" aria-hidden="true">
          {godlyStars.map(([x, y, size], i) => (
            <i
              key={i}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: size,
                height: size,
                animationDelay: `-${i * 0.29}s`,
              }}
            />
          ))}
        </span>
      )}
      <span className="number-box-content">{children ?? value}</span>
    </Tag>
  );
}
