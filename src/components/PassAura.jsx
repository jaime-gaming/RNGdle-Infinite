import React from "react";

const DIAL_TICKS = Array.from({ length: 24 }, (_, i) => i * 15);
const GILDED_MOTES = [
  { x: 16, y: 120, r: 1.8, d: "0s" },
  { x: 48, y: 132, r: 1.4, d: "0.7s" },
  { x: 96, y: 126, r: 2.1, d: "1.4s" },
  { x: 148, y: 130, r: 1.5, d: "0.3s" },
  { x: 184, y: 124, r: 1.9, d: "1.1s" },
  { x: 222, y: 128, r: 1.6, d: "1.9s" },
  { x: 260, y: 122, r: 1.8, d: "0.5s" },
  { x: 298, y: 130, r: 1.5, d: "1.6s" },
];

export default function PassAura({ aura }) {
  if (aura === "pass-zero-mark") {
    return (
      <span className="pass-aura pass-aura-vault-latch" aria-hidden="true">
        <span className="pv-plate" />
        <span className="pv-scan" />
        <svg
          className="pv-svg"
          viewBox="0 0 320 140"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            <linearGradient id="pv-steel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6b635b" />
              <stop offset="45%" stopColor="#2f2a25" />
              <stop offset="100%" stopColor="#4f463d" />
            </linearGradient>
            <linearGradient id="pv-brass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffe49e" />
              <stop offset="50%" stopColor="#ff9f1c" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>

          <rect
            x="4"
            y="4"
            width="312"
            height="132"
            rx="16"
            fill="none"
            stroke="url(#pv-steel)"
            strokeWidth="3.2"
          />
          <rect
            x="10"
            y="10"
            width="300"
            height="120"
            rx="12"
            fill="none"
            stroke="rgba(255, 159, 28, 0.36)"
            strokeWidth="1.2"
            strokeDasharray="10 6"
          />

          <path
            d="M4 28 L4 14 Q4 4 14 4 L40 4 L28 16 L16 16 L16 28 Z"
            fill="url(#pv-steel)"
          />
          <path
            d="M316 28 L316 14 Q316 4 306 4 L280 4 L292 16 L304 16 L304 28 Z"
            fill="url(#pv-steel)"
          />
          <path
            d="M4 112 L4 126 Q4 136 14 136 L40 136 L28 124 L16 124 L16 112 Z"
            fill="url(#pv-steel)"
          />
          <path
            d="M316 112 L316 126 Q316 136 306 136 L280 136 L292 124 L304 124 L304 112 Z"
            fill="url(#pv-steel)"
          />

          {[
            [18, 18],
            [302, 18],
            [18, 122],
            [302, 122],
          ].map(([cx, cy], index) => (
            <g key={index}>
              <circle cx={cx} cy={cy} r="4.2" fill="url(#pv-brass)" />
              <circle cx={cx} cy={cy} r="1.4" fill="#23180c" />
            </g>
          ))}

          <g className="pv-bolt pv-bolt-left">
            <rect
              x="6"
              y="42"
              width="16"
              height="12"
              rx="3"
              fill="url(#pv-brass)"
            />
            <rect
              x="6"
              y="86"
              width="16"
              height="12"
              rx="3"
              fill="url(#pv-brass)"
            />
            <rect
              x="2"
              y="59"
              width="22"
              height="22"
              rx="4"
              fill="url(#pv-steel)"
              stroke="url(#pv-brass)"
              strokeWidth="1.5"
            />
          </g>
          <g className="pv-bolt pv-bolt-right">
            <rect
              x="298"
              y="42"
              width="16"
              height="12"
              rx="3"
              fill="url(#pv-brass)"
            />
            <rect
              x="298"
              y="86"
              width="16"
              height="12"
              rx="3"
              fill="url(#pv-brass)"
            />
            <rect
              x="296"
              y="59"
              width="22"
              height="22"
              rx="4"
              fill="url(#pv-steel)"
              stroke="url(#pv-brass)"
              strokeWidth="1.5"
            />
          </g>

          <g className="pv-dial-outer" transform="translate(160 70)">
            <circle
              r="57"
              fill="none"
              stroke="rgba(255, 159, 28, 0.24)"
              strokeWidth="1.6"
            />
            <circle
              r="50"
              fill="none"
              stroke="rgba(255, 224, 158, 0.14)"
              strokeWidth="6"
              strokeDasharray="18 12"
            />
            {DIAL_TICKS.map((deg) => (
              <line
                key={deg}
                x1="0"
                y1={deg % 45 === 0 ? "-60" : "-56"}
                x2="0"
                y2="-50"
                stroke={
                  deg % 45 === 0 ? "#ff9f1c" : "rgba(255, 214, 140, 0.34)"
                }
                strokeWidth={deg % 45 === 0 ? "2" : "1"}
                transform={`rotate(${deg})`}
              />
            ))}
          </g>

          <g className="pv-dial-inner" transform="translate(160 70)">
            <circle
              r="39"
              fill="none"
              stroke="rgba(255, 159, 28, 0.34)"
              strokeWidth="1.4"
              strokeDasharray="8 8"
            />
          </g>

          <g className="pv-clasp">
            <path
              d="M142 3 L178 3 L172 19 L160 25 L148 19 Z"
              fill="#1b1612"
              stroke="url(#pv-brass)"
              strokeWidth="1.8"
            />
            <circle cx="160" cy="11.5" r="3" fill="#ff9f1c" />
            <path
              d="M158.6 13.5 L161.4 13.5 L162.4 19.5 L157.6 19.5 Z"
              fill="#ff9f1c"
            />
          </g>

          <path
            d="M134 136 L142 126 L178 126 L186 136 Z"
            fill="url(#pv-steel)"
            stroke="url(#pv-brass)"
            strokeWidth="1.3"
          />
        </svg>
      </span>
    );
  }

  if (aura === "pass-silver-thread") {
    return (
      <span className="pass-aura pass-aura-gilded-seam" aria-hidden="true">
        <span className="pg-beam" />
        <span className="pg-sheen" />
        <svg
          className="pg-svg"
          viewBox="0 0 320 140"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            <linearGradient id="pg-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff3b0" />
              <stop offset="35%" stopColor="#ffd166" />
              <stop offset="70%" stopColor="#ff9f1c" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="pg-seam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7d6" />
              <stop offset="50%" stopColor="#ffb703" />
              <stop offset="100%" stopColor="#fb8500" />
            </linearGradient>
            <filter id="pg-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            className="pg-crack"
            d="M42 4 L64 34 L52 62 L78 88 L64 136"
            fill="none"
            stroke="url(#pg-seam)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#pg-glow)"
          />
          <path
            className="pg-crack pg-crack-b"
            d="M278 4 L254 40 L268 74 L240 104 L256 136"
            fill="none"
            stroke="url(#pg-seam)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#pg-glow)"
          />
          <path
            className="pg-crack pg-crack-c"
            d="M4 50 L36 62 L64 34 M316 86 L282 72 L254 40"
            fill="none"
            stroke="url(#pg-seam)"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.78"
          />

          <rect
            x="4"
            y="4"
            width="312"
            height="132"
            rx="16"
            fill="none"
            stroke="url(#pg-gold)"
            strokeWidth="3.6"
          />
          <rect
            x="10"
            y="10"
            width="300"
            height="120"
            rx="12"
            fill="none"
            stroke="rgba(255, 225, 130, 0.5)"
            strokeWidth="1.2"
          />

          <line
            x1="8"
            y1="30"
            x2="312"
            y2="30"
            stroke="url(#pg-gold)"
            strokeWidth="1.2"
            opacity="0.4"
          />
          <line
            x1="8"
            y1="110"
            x2="312"
            y2="110"
            stroke="url(#pg-gold)"
            strokeWidth="1.2"
            opacity="0.4"
          />

          <path
            d="M12 42 C12 20, 20 12, 42 12 L52 12 C34 16, 20 26, 16 44 Z"
            fill="url(#pg-gold)"
          />
          <path
            d="M308 42 C308 20, 300 12, 278 12 L268 12 C286 16, 300 26, 304 44 Z"
            fill="url(#pg-gold)"
          />
          <path
            d="M12 98 C12 120, 20 128, 42 128 L52 128 C34 124, 20 114, 16 96 Z"
            fill="url(#pg-gold)"
          />
          <path
            d="M308 98 C308 120, 300 128, 278 128 L268 128 C286 124, 300 114, 304 96 Z"
            fill="url(#pg-gold)"
          />

          <g className="pg-crown" filter="url(#pg-glow)">
            <path
              d="M138 6 L149 16 L160 2 L171 16 L182 6 L176 23 L144 23 Z"
              fill="url(#pg-gold)"
              stroke="#5c2d06"
              strokeWidth="1.1"
            />
            <polygon points="160,11 165,16 160,21 155,16" fill="#fffbeb" />
          </g>

          <g>
            <polygon
              points="160,118 172,129 160,137 148,129"
              fill="url(#pg-gold)"
              stroke="#5c2d06"
              strokeWidth="1.1"
            />
            <polygon points="160,123 165,129 160,133 155,129" fill="#fffbeb" />
          </g>

          {GILDED_MOTES.map((mote, index) => (
            <circle
              key={index}
              className="pg-mote"
              cx={mote.x}
              cy={mote.y}
              r={mote.r}
              fill="#fff3b0"
              style={{ animationDelay: mote.d }}
            />
          ))}
        </svg>
      </span>
    );
  }

  return null;
}
