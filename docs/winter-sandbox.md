# Winter sandbox

Install dependencies with `npm ci`, then run `npm run sandbox:winter -- 1`
(or a number from 1 to 6). Each command starts its own local-only Vite server:

| Week              | Initial game time (UTC)  | Port |
| ----------------- | ------------------------ | ---- |
| 1                 | December 2, 2026, 12:00  | 5175 |
| 2                 | December 10, 2026, 12:00 | 5176 |
| 3                 | December 17, 2026, 12:00 | 5177 |
| 4                 | December 24, 2026, 12:00 | 5178 |
| 5                 | December 30, 2026, 12:00 | 5179 |
| 6 · Christmas Day | December 25, 2026, 12:00 | 5180 |

The game clock starts at that time and continues advancing; it is not frozen.
Reloading starts the preview clock at that initial time again, but keeps the
sandbox save. The servers use test mode, explicitly disable Firebase and require no Cloud
account. The simulated development authority is not the production Worker and
cannot test CL316, Firebase, real account security or a production deployment.
Each port has a separate browser origin and local save; changes in one sandbox
will not appear in the others. When no save exists, a disposable test profile
is created with 10 million EP, 250 Snowcoins and faster roll upgrades. Existing
saves on that origin are never overwritten by the seed. These are disposable
test profiles, not backups.
The preview clock is development-only and never enabled in production builds.
