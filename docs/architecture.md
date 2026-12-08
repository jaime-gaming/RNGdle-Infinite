# Architecture

RNGdle Infinite is a client-first React 19 + Vite 6 application backed by a Cloudflare Worker (`rngdle-infinite`), a Cloudflare Durable Object (`GameSessionDurableObject`), Firebase Auth, and Cloud Firestore.

## Layer overview

- **Client shell (`src/main.jsx`, `src/router.js`, `src/use-game-clock.js`)**
  - Client-side SPA routing across `/`, `/shop`, `/shop/<section>`, `/shop/chests/odds`, `/pass`, `/tasks`, `/badges`, `/history`, `/rebirth`, `/profile`, `/settings`, `/changelog`, `/about`, `/privacy`, and `/tos`.
  - When `progress.pendingChestUpgrade` is active, `App` renders the dedicated full-screen `<ChestUpgrade />` 4-click rarity forge (`Common → Rare → Epic` ladder + 4 strike seals). When `progress.pendingChest` is active, `App` renders the dedicated full-screen `<ChestOpening />` 6-reel view with manual unlock confirmation and suspense reveal. Both hide `<header>`, `<footer>`, and `<MobileTabBar>`.
  - Local theme state (`light`, `system`, `dark`, and the active Season 3 `season-3-pass` theme) writes `data-theme`, `data-pass-theme`, `--pass-accent`, and `--season-accent` onto `<html>`, initialized pre-paint by `public/theme-init.js`.
  - Audio is strictly limited to user-controlled notifications (`src/notifications.js`); gameplay screens, chests, and upgrades are silent.
  - `src/preview-seed.js` seeds local synthetic accounts strictly under `import.meta.env.DEV` and is stripped from production `dist/` bundles.

- **Scoring & RNG (`src/data/game-index.json`, `src/game-index.js`, `src/random.js`, `src/roll.worker.js`, `src/roll-client.js`)**
  - `public/data/ep-table.*.bin` (`Uint32` array of length `1,000,001`) and `public/data/badge-table.*.bin.gz` hold the precomputed scoring tables for integers `0..1,000,000`.
  - `src/random.js` uses `crypto.getRandomValues` with rejection sampling (`randomInt`, `randomNumber`, `randomUnit`) so draws are unbiased.
  - `src/roll.worker.js` evaluates normal rolls (`prepareRolls`) and conditional minimum-rarity single-number chest draws (`roll-chest` → `drawForMinTier`) off the main thread using `createScoreTable`.

- **State & persistence (`src/progress.js`, `src/use-progress.js`, `src/history-log.js`, `src/history-tally.js`, `src/save-codec.js`, `src/roll-arbiter.js`)**
  - `applyProgress` is a pure reducer covering rolls, shop upgrades, skills, companions, tasks, Battle Pass, rebirths, prestige, rollback, fresh starts, bookmarks (`25` max), seasonal chest upgrades (`chest-upgrade-start`, `chest-upgrade-tap`, `chest-upgrade-complete`), and atomic single-number chests (`chest-buy`, `chest-reveal-slot`, `chest-complete`).
  - `parseAndRepairProgress` defensively repairs corrupted saves, enforces balance/earning invariants, restores permanent receipts, and preserves retired event records.
  - History caps at `20,000` rows (`17,500` warning); evicted entries roll into `removedTotals` via `archiveRemoved` (`src/history-tally.js`). The activity feed collapses consecutive offline rolls into expandable groups, compacts non-roll logs to single-line rows, and supports category cleanup (`offline`, `logs`).
  - Saves compact through `rngvault4:` (binary columnar roll encoding + raw avatar bytes + key remapping + `fflate` deflate + Base85) in `src/save-codec.js`, decoding legacy `rngvault3:`/`rngvault2:`/`rngvault1:` and plain JSON transparently.
  - Profile cards (`src/profile-card.js`, `CARD_VERSION = 4`) carry verified historical event markers (`src/event-badges.js`: `RNGween2026`, `BlackFriday2026`, `RNGmas2026`) and optional Cloud-gated Discord handle badges.

- **Edge API (`src/edge-worker.js`, `src/game-api.js`, `src/discord-api.js`, `src/game-session.js`, `src/worker-firebase-auth.js`, `src/firestore-admin.js`)**
  - Handles `/api/game/status` and `/api/game/roll` with RS256 JWKS Firebase ID token verification, Firestore restriction reads, and per-user Durable Object cooldown enforcement.
  - Handles optional Cloud-Account-gated `/api/discord/status` and `/api/discord/share` backed by the Worker `DISCORD_WEBHOOK_URL` secret (using the player's RNGdle profile name when no Discord username is linked); when unset, `src/discord-webhook.js` caches `{ configured: false }` (5-minute TTL) and skips `POST` requests, copying formatted summaries directly to the clipboard.
  - Serves built SPA assets via Cloudflare `ASSETS` binding with fallback rules in `wrangler.jsonc` and cache/security headers in `public/_headers` (all HTML routes, including `/pass*`, use `Cache-Control: no-cache, must-revalidate`; `/version.json` uses `no-store`).

_Documentation updated January 3, 2027._
