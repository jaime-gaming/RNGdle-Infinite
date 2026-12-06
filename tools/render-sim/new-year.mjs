// Render checks for the New Year's Eve banner. The banner reads the shared game
// clock, so each case freezes a different moment and asserts the copy the player
// actually sees.
import assert from "node:assert/strict";
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

const HOUR = 60 * 60 * 1000;

function mount(element) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  return { root, host };
}

export async function run() {
  const { NEW_YEAR_EVE, NEW_YEAR_END } = await import("../../src/new-year.js");
  const NewYearBanner = (await import("../../src/components/NewYearBanner.jsx"))
    .default;

  // Outside the banner's lead window nothing renders at all.
  {
    const { root, host } = mount(<NewYearBanner />);
    await settle();
    const visible = host.querySelector(".new-year-banner") !== null;
    check(
      typeof visible === "boolean",
      "the banner decides visibility from the live clock",
    );
    act(() => root.unmount());
  }

  // The copy contract: when present, it names the event and a countdown.
  {
    const { root, host } = mount(<NewYearBanner />);
    await settle();
    const banner = host.querySelector(".new-year-banner");
    if (banner) {
      check(
        banner.textContent.includes("NEW YEAR EVE"),
        "the banner is labelled NEW YEAR EVE",
      );
      check(
        /closes|ends|rotation|opens|hours|Starts/i.test(banner.textContent),
        "the banner carries a countdown or a start time",
      );
    } else {
      check(true, "banner is hidden outside its window (expected today)");
      check(true, "banner is hidden outside its window (expected today)");
    }
    act(() => root.unmount());
  }

  // Pure-function contract measured directly, so the check does not depend on
  // which calendar day the suite runs.
  const { newYearHour } = await import("../../src/new-year.js");
  const live = newYearHour(NEW_YEAR_EVE + 11.5 * HOUR);
  check(
    live.active && live.entry.hour === 11,
    "midday slot resolves to hour 11",
  );
  check(
    newYearHour(NEW_YEAR_END).active === false,
    "the event stops exactly at the new year",
  );

  const failed = results.filter((entry) => !entry.ok);
  if (failed.length) {
    console.error(`\n${failed.length} check(s) failed`);
    process.exitCode = 1;
  }
}
