# Architecture

RNGdle Infinite is a client-first React 19 + Vite 6 application backed by a Cloudflare Worker (`rngdle-infinite`), a Cloudflare Durable Object (`GameSessionDurableObject`), Firebase Auth, and Cloud Firestore.

## Layer overview

- **Client shell (`src/main.jsx`, `src/router.js`, `src/use-game-clock.js`)**
  - Client-side SPA routing across `/`, `/shop`, `/shop/<section>`, `/pass`, `/tasks`, `/badges`, `/history`, `/rebirth`, `/profile`, `/settings`, `/changelog`, `/about`, `/privacy`, and `/tos`.
  - When `progress.pendingChest` is active, `App` renders the dedicated full-screen `<ChestOpening />` view without `<header>`, `<footer>`, or `<MobileTabBar>`.
  - Local theme state (`light`, `system`, `dark`, plus the permanent `rngmas-frost` keepsake when earned) writes `data-theme`, `data-rngmas-theme`, and `--season-accent` onto `<html>`.

- **Scoring & RNG (`src/data/game-index.json`, `src/game-index.js`, `src/random.js`, `src/roll.worker.js`, `src/roll-client.js`)**
  - `public/data/ep-table.*.bin` (`Uint32` array of length `1,000,001`) and `public/data/badge-table.*.bin.gz` hold the precomputed scoring tables for integers `0..1,000,000`.
  - `src/random.js` uses `crypto.getRandomValues` with rejection sampling (`randomInt`, `randomNumber`, `randomUnit`) so draws are unbiased.
  - `src/roll.worker.js` evaluates normal rolls (`prepareRolls`) and conditional minimum-rarity chest draws (`roll-chest` → `generateChestRolls(minTier, 6)`) off the main thread using `createScoreTable` and `drawForMinTier`.

- **State & persistence (`src/progress.js`, `src/use-progress.js`, `src/history-log.js`, `src/history-tally.js`, `src/save-codec.js`)**
  - `applyProgress` is a pure reducer covering rolls, shop upgrades, skills, companions, tasks, Battle Pass, rebirths, prestige, rollback, fresh starts, bookmarks (`25` max), and atomic chests (`chest-buy`, `chest-reveal-slot`, `chest-complete`).
  - `parseAndRepairProgress` defensively repairs corrupted saves, enforces balance/earning invariants, restores permanent receipts, and preserves retired event records.
  - History caps at `20,000` rows (`17,500` warning); evicted entries roll into `removedTotals` via `archiveRemoved` (`src/history-tally.js`).
  - Saves compact through `rngvault4:` (binary columnar roll encoding + raw avatar bytes + key remapping + `fflate` deflate + Base85) in `src/save-codec.js`, decoding legacy `rngvault3:`/`rngvault2:`/`rngvault1:` and plain JSON transparently.

- **Edge API (`src/edge-worker.js`, `src/game-api.js`, `src/game-session.js`, `src/worker-firebase-auth.js`, `src/firestore-admin.js`)**
  - Handles `/api/game/status` and `/api/game/roll` with RS256 JWKS Firebase ID token verification, Firestore restriction reads, and per-user Durable Object cooldown enforcement.
  - Serves built SPA assets via Cloudflare `ASSETS` binding with fallback rules in `wrangler.jsonc` and cache/security headers in `public/_headers` (all HTML routes, including `/pass*`, use `Cache-Control: no-cache, must-revalidate`; `/version.json` uses `no-store`).

_Documentation updated January 3, 2027._
