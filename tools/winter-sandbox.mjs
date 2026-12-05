import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const weeks = [
  { date: "2026-12-02T12:00:00Z", port: 5175 },
  { date: "2026-12-10T12:00:00Z", port: 5176 },
  { date: "2026-12-17T12:00:00Z", port: 5177 },
  { date: "2026-12-24T12:00:00Z", port: 5178 },
  { date: "2026-12-30T12:00:00Z", port: 5179 },
  { date: "2026-12-25T12:00:00Z", port: 5180 },
];
const arg = process.argv[2];
const week = /^[1-6]$/.test(arg ?? "") ? weeks[Number(arg) - 1] : null;
if (!week) {
  console.error(
    "Usage: npm run sandbox:winter -- <week 1-6; 6 is Christmas Day>",
  );
  process.exit(1);
}

const env = {
  ...process.env,
  VITE_WINTER_SANDBOX: "true",
  WINTER_SANDBOX_WEEK: arg,
  VITE_REQUIRE_CLOUD_ACCOUNT: "false",
  VITE_FIREBASE_API_KEY: "",
  VITE_FIREBASE_AUTH_DOMAIN: "",
  VITE_FIREBASE_PROJECT_ID: "",
  VITE_FIREBASE_APP_ID: "",
  VITE_GAME_PREVIEW_AT: String(Date.parse(week.date)),
};
console.log(
  `Winter sandbox week ${arg}: ${week.date}. Local profiles only; not production.`,
);
const vite = fileURLToPath(
  new URL("../node_modules/vite/bin/vite.js", import.meta.url),
);
const child = spawn(
  process.execPath,
  [
    vite,
    "--mode",
    "test",
    "--host",
    "0.0.0.0",
    "--port",
    String(week.port),
    "--strictPort",
  ],
  { env, stdio: "inherit" },
);
child.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
