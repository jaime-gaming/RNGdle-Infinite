import React from "react";
import { pathForPage, pathForSubpage } from "../router.js";

export default function WinterEventGuide({ status }) {
  return (
    <details className="winter-event-guide" aria-label="How RNGmas works" open>
      <summary>
        <strong>Welcome to the snow village</strong>
        <span>How to help prepare the great tree</span>
      </summary>
      <div>
        <strong>
          {status.active ? "Your winter route" : "Plan your winter route"}
        </strong>
        <p>
          {status.active
            ? "Help the village prepare its great tree! Your own rolls and claims fill your personal itinerary; there is no shared village counter."
            : status.over
              ? "The season has ended. Your permanent rewards are still yours."
              : "The November 28 update is a preview. The snow village opens December 1 at 00:00 UTC; Christmas mode remains off until then."}
        </p>
      </div>
      <ol>
        <li>
          <strong>Help the village</strong>
          <span>
            Main online rolls earn Snowcoins and progress missions in Tasks →
            RNGmas. Auto-Roll counts; offline and extra skill rolls do not.
          </span>
        </li>
        <li>
          <strong>Light the tree</strong>
          <span>
            In Shop → RNGmas, open today's Advent door before midnight UTC.
            Claim weekly chapters and timed activities before they close; missed
            windows cannot be caught up.
          </span>
        </li>
        <li>
          <strong>Visit the market</strong>
          <span>
            Spend Snowcoins on winter rewards in Shop. Auras and companion skins
            are permanent; boosts are banked for the Pass.
          </span>
        </li>
      </ol>
      <div className="winter-guide-links">
        <a
          className="secondary-button"
          href={`${pathForPage("tasks")}?event=rngmas`}
        >
          Event missions in Tasks →
        </a>
        <a className="secondary-button" href={pathForSubpage("shop", "rngmas")}>
          Calendar, collection & market →
        </a>
      </div>
      <p className="winter-guide-fine">
        No altered odds or cooldowns. Base companions are required to equip
        their skins. Unspent Snowcoins can only be spent while the market is
        open.
      </p>
    </details>
  );
}
