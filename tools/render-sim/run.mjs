import { installDom } from "./boot.mjs";
import { buildAndRun } from "./build.mjs";

installDom();
const suites = [
  new URL("./app-shell.mjs", import.meta.url).pathname,
  new URL("./chests.mjs", import.meta.url).pathname,
  new URL("./rngmas-retired.mjs", import.meta.url).pathname,
  new URL("./battle-pass.mjs", import.meta.url).pathname,
  new URL("./wardrobe.mjs", import.meta.url).pathname,
  new URL("./pass-season-switch.mjs", import.meta.url).pathname,
  new URL("./offline-overlay.mjs", import.meta.url).pathname,
  new URL("./profile-privacy.mjs", import.meta.url).pathname,
  new URL("./cloud-unavailable.mjs", import.meta.url).pathname,
  new URL("./cloud-fallback.mjs", import.meta.url).pathname,
  new URL("./cloud-fallback-integrity.mjs", import.meta.url).pathname,
  new URL("./history-and-dots.mjs", import.meta.url).pathname,
  new URL("./discord-and-compaction.mjs", import.meta.url).pathname,
];

let failed = false;
for (const suite of suites) {
  console.log(`\n### ${suite.split("/").pop()}`);
  if (buildAndRun(suite) !== 0) failed = true;
}
if (failed) process.exit(1);
console.log("\nRender checks passed.");
