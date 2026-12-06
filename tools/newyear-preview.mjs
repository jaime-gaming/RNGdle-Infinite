// Preview the New Year's Eve event without waiting for the calendar.
//
//   npm run preview:newyear            # hour 22 (x5, the loudest slot)
//   npm run preview:newyear -- 0       # hour 0 (x1.5, the opening slot)
//   npm run preview:newyear -- 30      # 30 Dec, the teaser day before
//
// The clock is passed through the environment, so it wins over .env.test and
// nothing is written to disk. Local profiles only: no Firebase configurables.

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { NEW_YEAR_EVE, NEW_YEAR_HOURS } from "../src/new-year.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const arg = process.argv[2];
const hour = /^\d{1,2}$/.test(arg ?? "") ? Number(arg) : 22;
if (hour > 23) {
  console.error("Usage: npm run preview:newyear -- <hour 0-23>");
  process.exit(1);
}

const teaser = process.argv[2] === "teaser";
// A minute into the slot, so the countdown has almost the whole hour to run.
const at = teaser
  ? NEW_YEAR_EVE - DAY_MS + 12 * HOUR_MS
  : NEW_YEAR_EVE + hour * HOUR_MS + 60 * 1000;

const slot = NEW_YEAR_HOURS[hour];
const when = new Date(at).toISOString().replace(".000Z", "Z");
console.log(
  teaser
    ? `New Year preview: teaser day, ${when} (banner counts down to the opening)`
    : `New Year preview: ${when} - hour ${hour}, "${slot.name}" x${slot.mult} EP`,
);

const env = {
  ...process.env,
  VITE_REQUIRE_CLOUD_ACCOUNT: "false",
  VITE_FIREBASE_API_KEY: "",
  VITE_FIREBASE_AUTH_DOMAIN: "",
  VITE_FIREBASE_PROJECT_ID: "",
  VITE_FIREBASE_APP_ID: "",
  VITE_GAME_PREVIEW_AT: String(at),
};

const vite = fileURLToPath(
  new URL("../node_modules/vite/bin/vite.js", import.meta.url),
);
const child = spawn(
  process.execPath,
  [vite, "--mode", "test", "--host", "0.0.0.0", "--port", "5181"],
  { env, stdio: "inherit" },
);
child.on("exit", (code) => process.exit(code ?? 0));
