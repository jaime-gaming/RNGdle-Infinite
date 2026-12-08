# Cloud Sync & Security

## Cloud save reconciliation & `CL302` pacing

- Online accounts store saves in Firestore under `player_saves/{uid}` with a companion rate-limit document enforcing a 2-second minimum interval (`CLOUD_SAVE_WRITE_INTERVAL_MS = 2_000`) between writes.
- `src/cloud-save.js` combines `last_write_at` with monotonic per-user tracking and cross-tab `localStorage` persistence (`rngdle-cloud-write-at-v1`) plus a `250 ms` buffer, clamping clock-skewed server waits (`cappedCloudWriteWaitMs`) to at most `2,000 ms`.
- `runCloudTransaction` retries write-cooldown errors, transient Firestore codes (`aborted`, `unavailable`, `deadline-exceeded`, `cancelled`), and a single recent-write clock-skew `permission-denied` denial while letting restricted accounts fail fast. Verified profile name reservations are cached per session to avoid redundant writes.
- `src/use-progress.js` guards `flush()` with an active concurrency lock (`flushing`), clears any overlapping debounce timer, skips dirty re-sync immediately after `applyCloudReconciliation`, wraps `cloudSaveWriteCooldownMs(userId)` in `try/catch`, keeps `status: "saving"` during automatic retries (`1..4`), and re-checks staleness (`active`, `cloudWriteVersion`, `cloudGate`) after every `await`.
- `compareProgress` and `scoreProgress` include retired RNGmas permanent flags (`participant`, `auras`, `skins`), lifetime `chests` counters, and `pendingChest` revealed-slot counts so cross-device reconciliation preserves active chest openings.
- **Multi-device concurrent roll arbitration (`src/roll-arbiter.js`):** When a signed-in Cloud account reconciles two divergent copies from the same profile and reset epoch with online primary rolls taken inside the same cooldown window (`Math.min(localCooldown, cloudCooldown) - 1,500 ms`), `arbitrateConcurrentCloudRolls` selects the **earliest valid roll timestamp** as authoritative and enforces its `cooldownUntil` floor on the winning save (`enforceWinningRollCooldown`). Later overlapping rolls are not saved online until the next cooldown elapses (the set-aside copy is written to the local recovery slot in Settings). Backwards clock skew behind the last shared roll anchor and far-future timestamps (`> now + 120 s`) cannot win, exact ties break deterministically by roll ID, and offline batches, multi-draw siblings (`:extra`), Flywheel instant rolls, sequential post-cooldown rolls, and explicit manual conflict choices are exempt. Same-browser multi-tab sessions also coordinate active Cloud roll leases via `localStorage` (`rngdle-cloud-roll-lock-v1`) and `BroadcastChannel`.

## Edge authority & rate limiting

- Cloud roll requests hit `/api/game/roll` on the Cloudflare Worker (`src/game-api.js`).
- Origin checks block cross-site POST requests (`Sec-Fetch-Site: cross-site` or mismatched `Origin`).
- Firebase ID tokens are verified against Google's RS256 JWKS (`src/worker-firebase-auth.js`).
- Per-user cooldowns and restriction confirmation run in `GameSessionDurableObject` (`src/game-session.js`).
- HTTP `429` cooldown responses forward the `Retry-After` header through `src/game-api.js` (`Retry-After` from the Durable Object, falling back to `Math.ceil(retryAfterMs / 1000)`).
- Transient outages (actual HTTP `0` or `500–599`) allow automatic local fallback marked per account/profile; server restrictions and `4xx` responses never trigger fallback.
- **Discord roll-sharing webhook (`src/discord-api.js`, `src/discord-webhook.js`):** Exposes `GET /api/discord/status` and `POST /api/discord/share` on the Cloudflare Worker using the optional `DISCORD_WEBHOOK_URL` secret (`wrangler secret put DISCORD_WEBHOOK_URL`). The webhook URL is strictly validated against `discord.com`/`discordapp.com` webhook routes and never exposed to browsers. Linking a Discord badge or sharing rolls to Discord requires a signed-in Cloud Account (sharing works directly with the player's RNGdle profile name when no Discord username is linked). Sharing requires same-origin `POST`, a verified Firebase ID token, strict payload validation, a 30-second per-user cooldown (`429` + `Retry-After`), and `allowed_mentions: { parse: [] }` to block mass pings. The client validates JSON `content-type`, caches `/api/discord/status` for 5 minutes (resetting on `503`/`404` or via `resetDiscordWebhookStatusCache()`), and skips `POST /api/discord/share` completely when unconfigured or on local/guest profiles, copying formatted text to the clipboard with zero console or HTTP errors.

## Client hardening

- **Vault save codec (`src/save-codec.js`):** `remapSaveKeys` strips prototype-pollution keys (`__proto__`, `constructor`, `prototype`), writes into null-prototype objects (`Object.create(null)`), and caps recursion depth (`32`).
- **Device identity (`src/account-security.js`):** `deviceId` requires cryptographically strong generation (`crypto.randomUUID` or `crypto.getRandomValues` — no `Math.random()` fallback) and enforces `/^[A-Za-z0-9._:-]{1,128}$/` on both local storage reads and `trusted_devices` arrays.
- **Anti-tamper save repair (`src/progress.js`):** `parseAndRepairProgress` validates balance against `totalEarned`, validates every pending chest slot against `manifest.population`, minimum tier, and reward table bounds, sanitizes `granted` payloads via `parseGranted`, and preserves permanent cosmetics + keepsakes via `preservePermanentCosmetics`.
- **Static security headers (`public/_headers`):** Ships `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Cross-Origin-Resource-Policy: same-origin`, and HSTS. Frame-denial headers are intentionally omitted so sandboxed previews can embed the app.

For vulnerability disclosure, see [`SECURITY.md`](../SECURITY.md).

_Documentation updated January 3, 2027._
