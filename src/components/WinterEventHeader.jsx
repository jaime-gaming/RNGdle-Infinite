import React from "react";
import WinterMotif from "./WinterMotif.jsx";
import WinterCountdown from "./WinterCountdown.jsx";
import { WINTER_GATHERINGS } from "../winter-festival.js";
import { WINTER_ROTATIONS } from "../winter-rotation.js";
import "../winter-village.css";

export default function WinterEventHeader({
  status,
  title = "RNGmas 2026",
  titleId,
  heading = "h2",
  subtitle = "Welcome to the snow village · Help prepare the great tree, one day at a time.",
  stats = true,
}) {
  const Heading = heading;
  return (
    <>
      <header className="winter-village-header" data-live={status.active}>
        <div className="winter-village-lights" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ "--bulb": i }} />
          ))}
        </div>
        <svg
          className="winter-village-silhouette"
          viewBox="0 0 500 110"
          preserveAspectRatio="xMaxYMax meet"
          aria-hidden="true"
        >
          <path
            d="M0 92 Q80 60 165 91 T320 91 T500 80 V110 H0Z"
            fill="#d5eee4"
          />
          <path
            d="M68 90V57L91 40l23 17v33M130 90V51l27-21 27 21v39M374 90V53l24-18 24 18v37"
            fill="#3c6555"
            stroke="#ecf8ed"
            strokeWidth="3"
          />
          <path
            d="M84 68h13v13H84z M151 63h12v13h-12z M392 64h12v13h-12z"
            fill="#f6d181"
          />
          <path
            d="M255 27 220 72h15l-19 20h78l-19-20h15z"
            fill="#194b3a"
            stroke="#e2f5e7"
            strokeWidth="3"
          />
          <path
            d="m255 20 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"
            fill="#f4d481"
          />
          <circle cx="246" cy="59" r="3" fill="#ed9e9c" />
          <circle cx="265" cy="70" r="3" fill="#f7d886" />
          <circle cx="239" cy="81" r="3" fill="#a9dcda" />
          <path
            d="M204 93h18v13h-18z M286 95h17v11h-17z"
            fill="#a7414b"
            stroke="#f6d181"
            strokeWidth="2"
          />
        </svg>
        <WinterMotif motif="tree" size={76} aria-hidden="true" />
        <div>
          <p className="eyebrow">DECEMBER 1, 2026 — JANUARY 2, 2027 · UTC</p>
          <Heading id={titleId}>{title}</Heading>
          <p>{subtitle}</p>
        </div>
        <div className="winter-village-status">
          <strong>
            {status.active
              ? "The village is open"
              : status.over
                ? "The season has ended"
                : "Opens December 1"}
          </strong>
          {!status.over && (
            <WinterCountdown
              until={status.active ? status.end : status.start}
              label={status.active ? "Season ends in" : "Opens in"}
            />
          )}
        </div>
      </header>
      {stats && (
        <div className="winter-village-stats" aria-label="Winter itinerary">
          <span>
            <strong>24</strong> daily doors + Christmas star
          </span>
          <span>
            <strong>5</strong> weekly chapters
          </span>
          <span>
            <strong>
              {WINTER_GATHERINGS.length} + {WINTER_ROTATIONS.length}
            </strong>{" "}
            gatherings + commissions
          </span>
        </div>
      )}
    </>
  );
}
