import React from "react";

const PALETTE = {
  common: {
    body: "#334155",
    bodyDark: "#1e293b",
    lid: "#475569",
    trim: "#cbd5e1",
    trimDark: "#64748b",
    glow: "#99a1af",
    core: "#e2e8f0",
    clasp: "#f1f5f9",
  },
  rare: {
    body: "#1e3a5f",
    bodyDark: "#0f2342",
    lid: "#254e82",
    trim: "#51a2ff",
    trimDark: "#1d4ed8",
    glow: "#51a2ff",
    core: "#bfdbfe",
    clasp: "#dbeafe",
  },
  epic: {
    body: "#3b1d5a",
    bodyDark: "#240f3b",
    lid: "#50287a",
    trim: "#c27aff",
    trimDark: "#7e22ce",
    glow: "#c27aff",
    core: "#f3e8ff",
    clasp: "#e9d5ff",
  },
  mythic: {
    body: "#56163a",
    bodyDark: "#360c24",
    lid: "#751e4f",
    trim: "#f472b6",
    trimDark: "#be185d",
    glow: "#fda5d5",
    core: "#fce7f3",
    clasp: "#fbcfe8",
  },
  godly: {
    body: "#5a3208",
    bodyDark: "#381e04",
    lid: "#78440c",
    trim: "#f59e0b",
    trimDark: "#b45309",
    glow: "#fde68a",
    core: "#fef9c3",
    clasp: "#fde68a",
  },
};

export default function ChestArt({
  tier = "common",
  progress = 0,
  size = 160,
  className = "",
  label,
}) {
  const colors = PALETTE[tier] ?? PALETTE.common;
  const uid = `chest-${tier}-${Math.round(size)}`;
  const clamped = Math.max(0, Math.min(1, progress));
  const lidLift = clamped * 18;
  const lidTilt = clamped * -5;
  const coreOpacity = clamped > 0 ? 0.28 + clamped * 0.72 : 0.14;

  return (
    <svg
      viewBox="0 0 220 180"
      width={size}
      height={Math.round(size * (180 / 220))}
      className={`chest-art chest-art-${tier} ${className}`.trim()}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : "true"}
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="54%" r="50%">
          <stop offset="0%" stopColor={colors.glow} stopOpacity="0.55" />
          <stop offset="65%" stopColor={colors.glow} stopOpacity="0.12" />
          <stop offset="100%" stopColor={colors.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.body} />
          <stop offset="100%" stopColor={colors.bodyDark} />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.lid} />
          <stop offset="100%" stopColor={colors.bodyDark} />
        </linearGradient>
        <linearGradient id={`${uid}-trim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.clasp} />
          <stop offset="50%" stopColor={colors.trim} />
          <stop offset="100%" stopColor={colors.trimDark} />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="148" rx="74" ry="15" fill="rgba(0,0,0,0.34)" />
      <ellipse
        cx="110"
        cy="96"
        rx="92"
        ry="72"
        fill={`url(#${uid}-aura)`}
        opacity={0.45 + clamped * 0.55}
      />

      {tier === "godly" && (
        <g opacity={0.42 + clamped * 0.4} stroke={colors.core} strokeWidth="2">
          <line x1="110" y1="12" x2="110" y2="28" strokeLinecap="round" />
          <line x1="60" y1="26" x2="70" y2="39" strokeLinecap="round" />
          <line x1="160" y1="26" x2="150" y2="39" strokeLinecap="round" />
          <line x1="34" y1="62" x2="48" y2="69" strokeLinecap="round" />
          <line x1="186" y1="62" x2="172" y2="69" strokeLinecap="round" />
        </g>
      )}

      {clamped > 0 && (
        <polygon
          points="44,92 176,92 198,28 22,28"
          fill={colors.core}
          opacity={clamped * 0.22}
        />
      )}

      <rect
        x="38"
        y="86"
        width="144"
        height="62"
        rx="10"
        fill={`url(#${uid}-body)`}
        stroke={`url(#${uid}-trim)`}
        strokeWidth="3.5"
      />
      <rect
        x="43"
        y="91"
        width="134"
        height="10"
        rx="3"
        fill={colors.core}
        opacity={coreOpacity}
      />
      <rect
        x="62"
        y="87"
        width="11"
        height="60"
        fill={`url(#${uid}-trim)`}
        opacity="0.92"
      />
      <rect
        x="147"
        y="87"
        width="11"
        height="60"
        fill={`url(#${uid}-trim)`}
        opacity="0.92"
      />
      <rect
        x="36"
        y="138"
        width="148"
        height="11"
        rx="4"
        fill={`url(#${uid}-trim)`}
      />

      {tier !== "common" && (
        <g stroke={colors.trim} strokeWidth="1.6" fill="none" opacity="0.55">
          <path d="M82 114 L92 104 L92 130 L82 122" />
          <path d="M138 114 L128 104 L128 130 L138 122" />
        </g>
      )}

      <g
        className="chest-art-lid"
        transform={`translate(0 ${-lidLift.toFixed(2)}) rotate(${lidTilt.toFixed(2)} 110 86)`}
      >
        <path
          d="M36 86 L48 48 Q110 34 172 48 L184 86 Z"
          fill={`url(#${uid}-lid)`}
          stroke={`url(#${uid}-trim)`}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M62 85 L68 45 L79 43 L73 85 Z"
          fill={`url(#${uid}-trim)`}
          opacity="0.95"
        />
        <path
          d="M158 85 L152 45 L141 43 L147 85 Z"
          fill={`url(#${uid}-trim)`}
          opacity="0.95"
        />
        <path
          d="M46 66 Q110 56 174 66"
          fill="none"
          stroke={colors.clasp}
          strokeWidth="2"
          opacity="0.35"
        />

        {tier === "rare" && (
          <polygon
            points="110,41 120,53 110,64 100,53"
            fill={colors.core}
            stroke={colors.trimDark}
            strokeWidth="2"
          />
        )}
        {tier === "epic" && (
          <g>
            <polygon
              points="110,36 123,53 110,67 97,53"
              fill={colors.core}
              stroke={colors.trim}
              strokeWidth="2"
            />
            <polygon points="110,42 117,53 110,61 103,53" fill={colors.trim} />
          </g>
        )}
        {tier === "mythic" && (
          <g>
            <path
              d="M90 54 L100 38 L110 47 L120 38 L130 54 L110 66 Z"
              fill={`url(#${uid}-trim)`}
              stroke={colors.core}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="110" cy="52" r="4.5" fill={colors.core} />
          </g>
        )}
        {tier === "godly" && (
          <g>
            <path
              d="M84 54 L94 31 L104 44 L110 24 L116 44 L126 31 L136 54 Z"
              fill={`url(#${uid}-trim)`}
              stroke={colors.core}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <polygon points="110,39 117,50 110,60 103,50" fill={colors.core} />
          </g>
        )}

        <rect
          x="33"
          y="78"
          width="154"
          height="11"
          rx="4"
          fill={`url(#${uid}-trim)`}
        />
      </g>

      <rect
        x="97"
        y="76"
        width="26"
        height="30"
        rx="6"
        fill={`url(#${uid}-trim)`}
        stroke={colors.bodyDark}
        strokeWidth="2.5"
      />
      <circle
        cx="110"
        cy="89"
        r="4.2"
        fill={clamped > 0 ? colors.core : colors.bodyDark}
      />
      <path
        d="M108 91 L112 91 L113.5 99 L106.5 99 Z"
        fill={clamped > 0 ? colors.core : colors.bodyDark}
      />
      <circle cx="51" cy="104" r="2.1" fill={colors.clasp} opacity="0.7" />
      <circle cx="169" cy="104" r="2.1" fill={colors.clasp} opacity="0.7" />
      <circle cx="51" cy="128" r="2.1" fill={colors.clasp} opacity="0.7" />
      <circle cx="169" cy="128" r="2.1" fill={colors.clasp} opacity="0.7" />
    </svg>
  );
}
