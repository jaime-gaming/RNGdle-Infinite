# Cloud, winter chapters and incident alerts: QA notes

- `npm run test:render`: passed, including five themed chapter pages, chapter
  navigation and Cloud fallback/recovery.
- `npm run verify:cloud`: passed simulated Cloud reconciliation and public profiles.
- `npm run audit:winter`: passed the deterministic calendar and economy audit.
- `npx playwright test tests/incident-io.spec.js tests/cloud-outage.spec.js
tests/cloud-recovery-client.spec.js tests/cloud-fallback.spec.js
tests/deployment-health.spec.js tests/game-authority.spec.js --workers=2`:
  38 passed.
- `npm run build` and `npm run test:worker`: passed; browser smoke was skipped
  because Chromium is not installed. Production and test builds emit an existing
  large-chunk warning.
- The broader winter/authority/incident Playwright run had 58 passing tests and
  15 browser tests unable to launch because Chromium could not be downloaded in
  this environment. It did not demonstrate browser regressions or visual layout.
- Formatting checks pass for changed files. The full `verify:release` check still
  reports pre-existing formatting in `src/rngmas.css` and `src/winter-missions.css`.
- Live Firebase secrets, the incident.io source/token and alert routing, deployed
  Durable Object migration, browser layout and authenticated Cloud rolls remain
  unverified. No production deployment, secret upload or rules deployment occurred.
