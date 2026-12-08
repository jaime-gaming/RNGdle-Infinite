import React from "react";

const MOTE_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];

const VAULT_AURA_IDS = new Set([
  "pass-zero-mark",
  "pass-silver-thread",
  "chest-brass",
  "chest-sapphire",
  "chest-amethyst",
  "chest-sunfire",
  "chest-sovereign",
]);

function dialTicks(count, rOuter, rInner, majorEvery = 4) {
  const lines = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const isMajor = i % majorEvery === 0;
    const inner = isMajor ? rInner - 3 : rInner;
    const x1 = 80 + Math.cos(angle) * rOuter;
    const y1 = 80 + Math.sin(angle) * rOuter;
    const x2 = 80 + Math.cos(angle) * inner;
    const y2 = 80 + Math.sin(angle) * inner;
    lines.push(
      <line
        key={i}
        x1={x1.toFixed(1)}
        y1={y1.toFixed(1)}
        x2={x2.toFixed(1)}
        y2={y2.toFixed(1)}
        strokeWidth={isMajor ? 1.5 : 0.85}
        opacity={isMajor ? 0.9 : 0.45}
      />,
    );
  }
  return lines;
}

function renderInnerOverlay(aura) {
  if (aura === "pass-silver-thread") {
    return (
      <svg
        className="va-surface-svg"
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        fill="none"
      >
        <g className="va-kintsugi-shadow">
          <path d="M-2 30 34 42 58 26 88 52 126 38 164 62 204 40 242 50" />
          <path d="M58 26 70 0M126 38 118 100M164 62 184 100M34 42 20 82" />
          <path d="M182 14 204 40 220 12" />
        </g>
        <g className="va-kintsugi-gold">
          <path d="M-2 30 34 42 58 26 88 52 126 38 164 62 204 40 242 50" />
          <path d="M58 26 70 0M126 38 118 100M164 62 184 100M34 42 20 82" />
          <path d="M182 14 204 40 220 12" />
        </g>
        <path
          className="va-kintsugi-pulse"
          d="M-2 30 34 42 58 26 88 52 126 38 164 62 204 40 242 50"
        />
      </svg>
    );
  }
  if (aura === "pass-zero-mark") {
    return (
      <svg
        className="va-surface-svg"
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        <rect
          x="7"
          y="7"
          width="226"
          height="86"
          rx="8"
          strokeWidth="1"
          opacity="0.34"
        />
        <line x1="20" y1="7" x2="20" y2="93" strokeWidth="0.9" opacity="0.22" />
        <line
          x1="220"
          y1="7"
          x2="220"
          y2="93"
          strokeWidth="0.9"
          opacity="0.22"
        />
        <circle cx="13.5" cy="14" r="1.8" fill="currentColor" opacity="0.55" />
        <circle cx="226.5" cy="14" r="1.8" fill="currentColor" opacity="0.55" />
        <circle cx="13.5" cy="86" r="1.8" fill="currentColor" opacity="0.55" />
        <circle cx="226.5" cy="86" r="1.8" fill="currentColor" opacity="0.55" />
      </svg>
    );
  }
  if (aura === "chest-sapphire") {
    return (
      <svg
        className="va-surface-svg"
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        fill="none"
      >
        <polygon points="0,0 74,0 38,100 0,100" fill="rgba(147,197,253,0.11)" />
        <polygon
          points="74,0 144,0 198,100 102,100"
          fill="rgba(59,130,246,0.09)"
        />
        <polygon
          points="184,0 240,0 240,68 156,28"
          fill="rgba(224,242,254,0.12)"
        />
        <path
          d="M16 14h208l8 12v48l-8 12H16l-8-12V26Z"
          stroke="rgba(191,219,254,0.34)"
          strokeWidth="1"
        />
        <path
          d="M0 0 16 14M240 0 224 14M0 100 16 86M240 100 224 86"
          stroke="rgba(191,219,254,0.28)"
          strokeWidth="0.9"
        />
      </svg>
    );
  }
  if (aura === "chest-amethyst") {
    return (
      <svg
        className="va-surface-svg"
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        fill="none"
      >
        <polygon
          points="0,100 0,24 28,58 18,100"
          fill="rgba(192,132,252,0.18)"
        />
        <polygon points="10,100 32,42 48,100" fill="rgba(168,85,247,0.12)" />
        <polygon
          points="240,100 240,22 212,56 222,100"
          fill="rgba(192,132,252,0.18)"
        />
        <polygon points="230,100 206,44 192,100" fill="rgba(168,85,247,0.12)" />
        <path
          d="M0 24 28 58M240 22 212 56M32 42 48 100M206 44 192 100"
          stroke="rgba(233,213,255,0.34)"
          strokeWidth="0.9"
        />
      </svg>
    );
  }
  if (aura === "chest-sovereign") {
    return (
      <svg
        className="va-surface-svg"
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        fill="none"
        stroke="rgba(253,224,71,0.32)"
      >
        <rect x="6" y="6" width="228" height="88" rx="8" strokeWidth="1.2" />
        <rect
          x="11"
          y="11"
          width="218"
          height="78"
          rx="5"
          strokeWidth="0.7"
          opacity="0.65"
        />
        <path
          d="M6 22 22 6M218 6 234 22M6 78 22 94M218 94 234 78"
          strokeWidth="1"
        />
      </svg>
    );
  }
  if (aura === "chest-sunfire") {
    return (
      <svg
        className="va-surface-svg"
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        fill="none"
        stroke="rgba(253,186,116,0.3)"
      >
        <path d="M10 88q40-12 70 0M160 88q40-12 70 0" strokeWidth="1.1" />
        <path d="M12 16h34l10-6h128l10 6h34" strokeWidth="0.9" opacity="0.6" />
        <path d="M12 84h34l10 6h128l10-6h34" strokeWidth="0.9" opacity="0.6" />
      </svg>
    );
  }
  return (
    <svg
      className="va-surface-svg"
      viewBox="0 0 240 100"
      preserveAspectRatio="none"
      fill="none"
      stroke="rgba(212,164,78,0.34)"
    >
      <rect x="7" y="7" width="226" height="86" rx="7" strokeWidth="1" />
      <circle cx="14" cy="14" r="1.6" fill="rgba(245,208,122,0.55)" />
      <circle cx="226" cy="14" r="1.6" fill="rgba(245,208,122,0.55)" />
      <circle cx="14" cy="86" r="1.6" fill="rgba(245,208,122,0.55)" />
      <circle cx="226" cy="86" r="1.6" fill="rgba(245,208,122,0.55)" />
    </svg>
  );
}

function renderSeal(aura) {
  if (aura === "pass-zero-mark") {
    return (
      <>
        <svg
          className="aura-seal va-seal-outer"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <circle
            cx="80"
            cy="80"
            r="72"
            strokeWidth="1.2"
            strokeDasharray="18 6 4 6"
          />
          <circle cx="80" cy="80" r="64" strokeWidth="0.9" opacity="0.7" />
          {dialTicks(36, 70, 64, 3)}
        </svg>
        <svg
          className="aura-seal va-seal-inner"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <circle
            cx="80"
            cy="80"
            r="52"
            strokeWidth="1"
            strokeDasharray="8 8"
          />
          <path
            d="M80 20v12M80 128v12M20 80h12M128 80h12"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </>
    );
  }
  if (aura === "pass-silver-thread") {
    return (
      <>
        <svg
          className="aura-seal va-seal-outer"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="80" cy="80" r="71" strokeWidth="1.1" />
          <circle
            cx="80"
            cy="80"
            r="61"
            strokeWidth="0.8"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          {dialTicks(16, 75, 56, 2)}
        </svg>
        <svg
          className="aura-seal va-seal-inner"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <polygon
            points="80,22 92,68 138,80 92,92 80,138 68,92 22,80 68,68"
            strokeWidth="1"
            opacity="0.7"
          />
        </svg>
      </>
    );
  }
  if (aura === "chest-brass") {
    return (
      <svg
        className="aura-seal va-seal-outer"
        viewBox="0 0 160 160"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="80" cy="80" r="69" strokeWidth="1.2" />
        <circle
          cx="80"
          cy="80"
          r="58"
          strokeWidth="0.9"
          strokeDasharray="14 6"
        />
        {dialTicks(24, 74, 68, 6)}
      </svg>
    );
  }
  if (aura === "chest-sapphire") {
    return (
      <>
        <svg
          className="aura-seal va-seal-outer"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <polygon
            points="52,12 108,12 148,52 148,108 108,148 52,148 12,108 12,52"
            strokeWidth="1.2"
          />
          <polygon
            points="58,24 102,24 136,58 136,102 102,136 58,136 24,102 24,58"
            strokeWidth="0.85"
            opacity="0.7"
          />
          <path
            d="M52 12 58 24M108 12 102 24M148 52 136 58M148 108 136 102M108 148 102 136M52 148 58 136M12 108 24 102M12 52 24 58"
            strokeWidth="0.8"
            opacity="0.65"
          />
        </svg>
        <svg
          className="aura-seal va-seal-inner"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <polygon
            points="80,18 142,80 80,142 18,80"
            strokeWidth="0.9"
            opacity="0.6"
          />
        </svg>
      </>
    );
  }
  if (aura === "chest-amethyst") {
    return (
      <svg
        className="aura-seal va-seal-outer"
        viewBox="0 0 160 160"
        fill="none"
        stroke="currentColor"
      >
        <polygon
          points="80,8 142,44 142,116 80,152 18,116 18,44"
          strokeWidth="1.2"
        />
        <polygon
          points="80,152 18,116 18,44 80,8 142,44 142,116"
          transform="rotate(30 80 80)"
          strokeWidth="0.9"
          opacity="0.6"
        />
        <circle
          cx="80"
          cy="80"
          r="56"
          strokeWidth="0.8"
          strokeDasharray="3 9"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (aura === "chest-sunfire") {
    return (
      <>
        <svg
          className="aura-seal va-seal-outer"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <circle
            cx="80"
            cy="80"
            r="72"
            strokeWidth="1.3"
            strokeDasharray="24 7"
          />
          <circle cx="80" cy="80" r="61" strokeWidth="0.9" />
          {dialTicks(24, 78, 62, 3)}
        </svg>
        <svg
          className="aura-seal va-seal-inner"
          viewBox="0 0 160 160"
          fill="none"
          stroke="currentColor"
        >
          <ellipse
            cx="80"
            cy="80"
            rx="64"
            ry="30"
            strokeWidth="0.95"
            opacity="0.7"
          />
          <ellipse
            cx="80"
            cy="80"
            rx="30"
            ry="64"
            strokeWidth="0.95"
            opacity="0.7"
          />
        </svg>
      </>
    );
  }
  return (
    <>
      <svg
        className="aura-seal va-seal-outer"
        viewBox="0 0 160 160"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="80" cy="80" r="74" strokeWidth="1.4" />
        <circle
          cx="80"
          cy="80"
          r="67"
          strokeWidth="0.8"
          strokeDasharray="2 5"
          strokeLinecap="round"
        />
        {dialTicks(32, 79, 59, 4)}
      </svg>
      <svg
        className="aura-seal va-seal-inner"
        viewBox="0 0 160 160"
        fill="none"
        stroke="currentColor"
      >
        <rect
          x="34"
          y="34"
          width="92"
          height="92"
          strokeWidth="1"
          opacity="0.72"
        />
        <rect
          x="34"
          y="34"
          width="92"
          height="92"
          transform="rotate(45 80 80)"
          strokeWidth="1"
          opacity="0.72"
        />
        <circle
          cx="80"
          cy="80"
          r="46"
          strokeWidth="0.85"
          strokeDasharray="10 6"
        />
      </svg>
    </>
  );
}

function renderFiligree(aura) {
  if (aura === "chest-sovereign") {
    return (
      <svg
        className="aura-filigree"
        viewBox="0 0 220 100"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        <path
          d="M2 30V10L10 2h28M182 2h28l8 8v20M218 70v20l-8 8h-28M38 98H10l-8-8V70"
          strokeWidth="1.5"
        />
        <path
          d="M8 24V13l5-5h17M190 8h17l5 5v11M212 76v11l-5 5h-17M30 92H13l-5-5V76"
          strokeWidth="0.9"
          opacity="0.75"
        />
        <path
          d="M58 98q24-9 42 0M120 98q18-9 42 0M104 98l6-5 6 5-6 4Z"
          strokeWidth="1.1"
        />
      </svg>
    );
  }
  if (aura === "pass-zero-mark") {
    return (
      <svg
        className="aura-filigree"
        viewBox="0 0 220 100"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        <path
          d="M2 32V8l6-6h26M186 2h26l6 6v24M218 68v24l-6 6h-26M34 98H8l-6-6V68"
          strokeWidth="1.7"
        />
        <path
          d="M64 2h92M64 98h92"
          strokeWidth="0.95"
          strokeDasharray="14 6"
          opacity="0.65"
        />
      </svg>
    );
  }
  return (
    <svg
      className="aura-filigree"
      viewBox="0 0 220 100"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M2 28V10q0-8 8-8h22M188 2h22q8 0 8 8v18M218 72v18q0 8-8 8h-22M32 98H10q-8 0-8-8V72"
        strokeWidth="1.35"
      />
      <path
        d="m6 17 5-6 6-5M203 6l6 5 5 6M214 83l-5 6-6 5M17 94l-6-5-5-6"
        strokeWidth="0.95"
        opacity="0.72"
      />
    </svg>
  );
}

function renderCrest(aura) {
  if (aura === "pass-zero-mark") {
    return (
      <svg
        viewBox="0 0 32 32"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 13V9.5a6 6 0 0 1 12 0V13" />
        <rect x="6" y="13" width="20" height="14" rx="3" />
        <circle cx="16" cy="19" r="2.1" fill="currentColor" stroke="none" />
        <path d="M16 20.5V24" strokeWidth="2" />
      </svg>
    );
  }
  if (aura === "pass-silver-thread") {
    return (
      <svg
        viewBox="0 0 32 32"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <polygon points="16,3 27,16 16,29 5,16" />
        <polygon
          points="16,8 22,16 16,24 10,16"
          fill="currentColor"
          opacity="0.28"
        />
        <path d="M16 3v5M16 24v5M5 16h5M22 16h5" />
      </svg>
    );
  }
  if (aura === "chest-brass") {
    return (
      <svg
        viewBox="0 0 32 32"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="16" cy="11" r="5" />
        <path d="M16 16v12M16 22h4M16 26h3" />
      </svg>
    );
  }
  if (aura === "chest-sapphire") {
    return (
      <svg
        viewBox="0 0 32 32"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <polygon points="16,2 26,12 16,30 6,12" />
        <polygon
          points="16,7 21,12 16,22 11,12"
          fill="currentColor"
          opacity="0.32"
        />
        <path d="M6 12h20" opacity="0.7" />
      </svg>
    );
  }
  if (aura === "chest-amethyst") {
    return (
      <svg
        viewBox="0 0 32 32"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <polygon
          points="16,3 21,11 19,27 13,27 11,11"
          fill="currentColor"
          opacity="0.24"
        />
        <polygon points="16,3 21,11 19,27 13,27 11,11" />
        <path d="M11 15 6 12l2 14h5M21 15l5-3-2 14h-5M16 3v24" opacity="0.85" />
      </svg>
    );
  }
  if (aura === "chest-sunfire") {
    return (
      <svg
        viewBox="0 0 32 32"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="16" cy="16" r="5.5" fill="currentColor" opacity="0.28" />
        <circle cx="16" cy="16" r="5.5" />
        <path d="M16 3v5M16 24v5M3 16h5M24 16h5M6.8 6.8l3.5 3.5M21.7 21.7l3.5 3.5M25.2 6.8l-3.5 3.5M10.3 21.7l-3.5 3.5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 40 30"
      width="30"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path
        d="M4 23 7 9l8 6 5-11 5 11 8-6 3 14Z"
        fill="currentColor"
        opacity="0.24"
      />
      <path d="M4 23 7 9l8 6 5-11 5 11 8-6 3 14Z" />
      <rect x="6" y="23" width="28" height="4" rx="1.5" />
      <circle cx="20" cy="3.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="7" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="33" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
      <polygon
        points="20,13 22.8,17 20,21 17.2,17"
        fill="currentColor"
        stroke="none"
        opacity="0.85"
      />
    </svg>
  );
}

function renderGuardian(aura, side) {
  const flip = side === "right" ? "scale(-1 1)" : undefined;
  if (aura === "pass-zero-mark") {
    return (
      <svg
        viewBox="0 0 22 44"
        width="18"
        height="36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        style={flip ? { transform: flip } : undefined}
      >
        <rect
          x="3"
          y="4"
          width="15"
          height="6"
          rx="2"
          fill="currentColor"
          opacity="0.28"
        />
        <rect x="3" y="4" width="15" height="6" rx="2" />
        <rect
          x="1"
          y="19"
          width="17"
          height="6"
          rx="2"
          fill="currentColor"
          opacity="0.35"
        />
        <rect x="1" y="19" width="17" height="6" rx="2" />
        <rect
          x="3"
          y="34"
          width="15"
          height="6"
          rx="2"
          fill="currentColor"
          opacity="0.28"
        />
        <rect x="3" y="34" width="15" height="6" rx="2" />
        <line x1="18" y1="2" x2="18" y2="42" strokeWidth="1.8" />
      </svg>
    );
  }
  if (aura === "pass-silver-thread") {
    return (
      <svg
        viewBox="0 0 22 44"
        width="18"
        height="36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        style={flip ? { transform: flip } : undefined}
      >
        <path d="M19 4C9 4 5 11 5 17c0 3 2 5 5 5-3 0-5 2-5 5 0 6 4 13 14 13" />
        <polygon
          points="10,22 14,17 18,22 14,27"
          fill="currentColor"
          opacity="0.35"
        />
        <circle cx="14" cy="9" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="14" cy="35" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (aura === "chest-brass") {
    return (
      <svg
        viewBox="0 0 20 38"
        width="16"
        height="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        style={flip ? { transform: flip } : undefined}
      >
        <path d="M17 5H8l-4 5v18l4 5h9Z" fill="currentColor" opacity="0.2" />
        <circle cx="11" cy="12" r="1.6" fill="currentColor" stroke="none" />
        <circle cx="11" cy="26" r="1.6" fill="currentColor" stroke="none" />
        <line x1="8" y1="19" x2="16" y2="19" />
      </svg>
    );
  }
  if (aura === "chest-sapphire") {
    return (
      <svg
        viewBox="0 0 22 42"
        width="18"
        height="34"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        style={flip ? { transform: flip } : undefined}
      >
        <polygon
          points="18,4 4,21 18,38 14,21"
          fill="currentColor"
          opacity="0.26"
        />
        <polygon points="18,4 4,21 18,38 14,21" />
        <line x1="4" y1="21" x2="14" y2="21" />
      </svg>
    );
  }
  if (aura === "chest-amethyst") {
    return (
      <svg
        viewBox="0 0 22 44"
        width="18"
        height="36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        style={flip ? { transform: flip } : undefined}
      >
        <polygon
          points="19,6 7,14 10,27 19,25"
          fill="currentColor"
          opacity="0.26"
        />
        <polygon points="19,6 7,14 10,27 19,25" />
        <polygon
          points="19,22 4,31 11,40 19,37"
          fill="currentColor"
          opacity="0.2"
        />
        <polygon points="19,22 4,31 11,40 19,37" />
      </svg>
    );
  }
  if (aura === "chest-sunfire") {
    return (
      <svg
        viewBox="0 0 24 46"
        width="20"
        height="38"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={flip ? { transform: flip } : undefined}
      >
        <path d="M20 5 6 15l7 8-7 8 14 10" />
        <path d="M19 13 11 23l8 10" opacity="0.7" />
        <polygon
          points="4,23 9,19 13,23 9,27"
          fill="currentColor"
          opacity="0.38"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 50"
      width="20"
      height="42"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      style={flip ? { transform: flip } : undefined}
    >
      <path d="M19 3 13 9v32l6 6" />
      <polygon
        points="13,15 5,25 13,35 19,25"
        fill="currentColor"
        opacity="0.26"
      />
      <polygon points="13,15 5,25 13,35 19,25" />
      <circle cx="13" cy="6" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="13" cy="44" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function VaultAura({ aura }) {
  if (!VAULT_AURA_IDS.has(aura)) return null;
  const slug = aura.replace(/^pass-|^chest-/, "");
  const kind = aura.startsWith("pass-") ? "pass" : "chest";

  return (
    <span className={`vault-aura va-${kind} va-${slug}`}>
      <span className="aura-atmosphere va-atmosphere" />
      {renderSeal(aura)}
      <span className="va-surface-wrap">
        {renderInnerOverlay(aura)}
        <span className="va-sheen" />
      </span>
      {renderFiligree(aura)}
      <span className="aura-crest va-crest">{renderCrest(aura)}</span>
      <span className="aura-guardian aura-guardian-left va-guardian va-guardian-left">
        {renderGuardian(aura, "left")}
      </span>
      <span className="aura-guardian aura-guardian-right va-guardian va-guardian-right">
        {renderGuardian(aura, "right")}
      </span>
      <span className="aura-orbit-dot va-orbit" />
      <span className="aura-orbit-dot aura-orbit-dot-second va-orbit" />
      <span className="aura-motes va-motes">
        {MOTE_SLOTS.map((i) => (
          <i key={i} style={{ "--mote": i }} />
        ))}
      </span>
    </span>
  );
}
