import React, { useId } from "react";

const PALETTE = {
  common: {
    body: "#334155",
    bodyDark: "#1a2230",
    lid: "#475569",
    lidTop: "#64748b",
    trim: "#cbd5e1",
    trimDark: "#64748b",
    highlight: "#f1f5f9",
    seam: "#e2e8f0",
  },
  rare: {
    body: "#1b3a63",
    bodyDark: "#0e203a",
    lid: "#254f85",
    lidTop: "#3b82f6",
    trim: "#7db8ff",
    trimDark: "#1d4ed8",
    highlight: "#dbeafe",
    seam: "#93c5fd",
  },
  epic: {
    body: "#3b1c5c",
    bodyDark: "#200d36",
    lid: "#50277c",
    lidTop: "#7e3bc4",
    trim: "#cfa0ff",
    trimDark: "#6d28d9",
    highlight: "#f3e8ff",
    seam: "#d8b4fe",
  },
  mythic: {
    body: "#56173a",
    bodyDark: "#300a1f",
    lid: "#73204f",
    lidTop: "#a6306f",
    trim: "#f9a8d4",
    trimDark: "#be185d",
    highlight: "#fce7f3",
    seam: "#f472b6",
  },
  godly: {
    body: "#4f2e08",
    bodyDark: "#291603",
    lid: "#6d400b",
    lidTop: "#a16207",
    trim: "#facc15",
    trimDark: "#a16207",
    highlight: "#fef9c3",
    seam: "#fde047",
  },
};

const SEASONAL_BODY = {
  common: {
    body: "#4a2707",
    bodyDark: "#261202",
    lid: "#6b3809",
    lidTop: "#9a500c",
    trim: "#ff9f1c",
    trimDark: "#b45309",
    highlight: "#ffe4b5",
    seam: "#ffd166",
    badge: "#e2e8f0",
  },
  rare: {
    body: "#283148",
    bodyDark: "#141926",
    lid: "#374463",
    lidTop: "#4f628c",
    trim: "#ff9f1c",
    trimDark: "#b45309",
    highlight: "#ffebc2",
    seam: "#7db8ff",
    badge: "#60a5fa",
  },
  epic: {
    body: "#3d1e4a",
    bodyDark: "#1f0e27",
    lid: "#532a64",
    lidTop: "#713b88",
    trim: "#ff9f1c",
    trimDark: "#b45309",
    highlight: "#ffebc2",
    seam: "#d8b4fe",
    badge: "#c084fc",
  },
};

export default function ChestArt({
  tier = "common",
  seasonal = false,
  seasonNumber = 3,
  progress = 0,
  size = 160,
  className = "",
  label,
}) {
  const rawId = useId();
  const uid = `ca-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const colors = seasonal
    ? (SEASONAL_BODY[tier] ?? SEASONAL_BODY.common)
    : (PALETTE[tier] ?? PALETTE.common);
  const clamped = Math.max(0, Math.min(1, progress));
  const lidLift = clamped * 16;
  const lidTilt = clamped * -4.5;
  const seamOpacity = clamped > 0 ? 0.35 + clamped * 0.65 : 0.12;
  const roman = seasonNumber === 3 ? "III" : `S${seasonNumber}`;

  return (
    <svg
      viewBox="0 0 220 176"
      width={size}
      height={Math.round(size * (176 / 220))}
      className={`chest-art chest-art-${tier} ${seasonal ? "is-seasonal" : ""} ${className}`.trim()}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : "true"}
    >
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.body} />
          <stop offset="100%" stopColor={colors.bodyDark} />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.lidTop} />
          <stop offset="42%" stopColor={colors.lid} />
          <stop offset="100%" stopColor={colors.bodyDark} />
        </linearGradient>
        <linearGradient id={`${uid}-trim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.highlight} />
          <stop offset="46%" stopColor={colors.trim} />
          <stop offset="100%" stopColor={colors.trimDark} />
        </linearGradient>
        <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={colors.trimDark} />
          <stop offset="45%" stopColor={colors.highlight} />
          <stop offset="100%" stopColor={colors.trimDark} />
        </linearGradient>
        <linearGradient id={`${uid}-beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={colors.seam} stopOpacity="0.45" />
          <stop offset="100%" stopColor={colors.seam} stopOpacity="0" />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="150" rx="78" ry="12" fill="rgba(0,0,0,0.28)" />

      {clamped > 0 && (
        <polygon
          points="42,90 178,90 198,22 22,22"
          fill={`url(#${uid}-beam)`}
          opacity={clamped}
        />
      )}

      <rect
        x="34"
        y="86"
        width="152"
        height="62"
        rx="8"
        fill={`url(#${uid}-body)`}
        stroke={`url(#${uid}-trim)`}
        strokeWidth="3.2"
      />

      <line
        x1="37"
        y1="106"
        x2="183"
        y2="106"
        stroke="rgba(0,0,0,0.28)"
        strokeWidth="1.2"
      />
      <line
        x1="37"
        y1="128"
        x2="183"
        y2="128"
        stroke="rgba(0,0,0,0.28)"
        strokeWidth="1.2"
      />

      <rect
        x="40"
        y="89"
        width="140"
        height="7"
        rx="2"
        fill={colors.seam}
        opacity={seamOpacity}
      />

      <rect x="57" y="87" width="12" height="60" fill={`url(#${uid}-band)`} />
      <rect x="151" y="87" width="12" height="60" fill={`url(#${uid}-band)`} />

      {[98, 118, 138].map((y) => (
        <g key={y} fill={colors.bodyDark} opacity="0.62">
          <circle cx="63" cy={y} r="1.7" />
          <circle cx="157" cy={y} r="1.7" />
        </g>
      ))}

      <rect
        x="32"
        y="138"
        width="18"
        height="12"
        rx="3"
        fill={`url(#${uid}-trim)`}
      />
      <rect
        x="170"
        y="138"
        width="18"
        height="12"
        rx="3"
        fill={`url(#${uid}-trim)`}
      />

      {/* Body lock socket so the clasp overlaps cleanly and separates when the lid lifts */}
      <rect
        x="97"
        y="86"
        width="26"
        height="20"
        rx="4"
        fill={colors.bodyDark}
        stroke={`url(#${uid}-trim)`}
        strokeWidth="1.5"
      />
      <circle cx="110" cy="96" r="2.8" fill={colors.seam} opacity="0.65" />

      <g
        transform={`translate(0 ${(-lidLift).toFixed(1)}) rotate(${lidTilt.toFixed(1)} 110 86)`}
      >
        <path
          d="M32 84V63c0-18 14-31 32-31h92c18 0 32 13 32 31v21Z"
          fill={`url(#${uid}-lid)`}
          stroke={`url(#${uid}-trim)`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        <path
          d="M42 52c8-10 18-13 31-13h74c13 0 23 3 31 13"
          fill="none"
          stroke={colors.highlight}
          strokeOpacity="0.28"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        <line
          x1="35"
          y1="67"
          x2="185"
          y2="67"
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="1.2"
        />

        <path d="M57 83V33h12v50Z" fill={`url(#${uid}-band)`} />
        <path d="M151 83V33h12v50Z" fill={`url(#${uid}-band)`} />

        <rect
          x="29"
          y="78"
          width="162"
          height="10"
          rx="4"
          fill={`url(#${uid}-trim)`}
        />

        {seasonal && (
          <g transform="translate(110 52)">
            <polygon
              points="0,-13 18,-6 18,7 0,14 -18,7 -18,-6"
              fill={colors.bodyDark}
              stroke={colors.highlight}
              strokeWidth="1.6"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fontFamily='"Space Mono", monospace'
              fill={colors.badge ?? colors.highlight}
              letterSpacing="0.06em"
            >
              {roman}
            </text>
          </g>
        )}

        <rect
          x="95"
          y="72"
          width="30"
          height="31"
          rx="6"
          fill={`url(#${uid}-trim)`}
          stroke={colors.bodyDark}
          strokeWidth="1.6"
        />
        <rect
          x="100"
          y="77"
          width="20"
          height="21"
          rx="3.5"
          fill={colors.bodyDark}
        />
        <circle cx="110" cy="85" r="3.4" fill={colors.seam} />
        <path d="M108.4 87.2h3.2l1 6.8h-5.2Z" fill={colors.seam} />
      </g>
    </svg>
  );
}
