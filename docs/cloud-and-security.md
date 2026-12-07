# Cloud Sync & Security

## Cloud save reconciliation & `CL302` pacing

- Online accounts store saves in Firestore under `player_saves/{uid}` with a companion rate-limit document enforcing a 2-second minimum interval (`CLOUD_SAVE_WRITE_INTERVAL_MS = 2_000`) between writes.
- `src/cloud-save.js` tracks both the server `last_write_at` timestamp and an in-memory monotonic per-user write timestamp (`lastLocalCloudWriteByUser`) plus a `250 ms` clock-skew buffer.
- `runCloudTransaction` retries transient write-cooldown rejections up to three times with progressive backoff (`2_000 + 250 * (attempt + 1) ms`).
- `src/use-progress.js` guards `flush()` with an active concurrency lock (`flushing`), wraps `cloudSaveWriteCooldownMs(userId)` in `try/catch`, and re-checks staleness (`active`, `cloudWriteVersion`, `cloudGate`) after every `await` so overlapping focus/visibility/debounce triggers cannot race the 2-second rule (`CL302`).
- `compareProgress` and `scoreProgress` include retired RNGmas permanent flags (`participant`, `frostfallKeepsake`, `auras`, `skins`), lifetime `chests` counters, and `pendingChest` revealed-slot counts so cross-device reconciliation preserves active chest openings.

## Edge authority & rate limiting

- Cloud roll requests hit `/api/game/roll` on the Cloudflare Worker (`src/game-api.js`).
- Origin checks block cross-site POST requests (`Sec-Fetch-Site: cross-site` or mismatched `Origin`).
- Firebase ID tokens are verified against Google's RS256 JWKS (`src/worker-firebase-auth.js`).
- Per-user cooldowns and restriction confirmation run in `GameSessionDurableObject` (`src/game-session.js`).
- HTTP `429` cooldown responses forward the `Retry-After` header through `src/game-api.js` (`Retry-After` from the Durable Object, falling back to `Math.ceil(retryAfterMs / 1000)`).
- Transient outages (actual HTTP `0` or `500–599`) allow automatic local fallback marked per account/profile; server restrictions and `4xx` responses never trigger fallback.

## Client hardening

- **Vault save codec (`src/save-codec.js`):** `remapSaveKeys` strips prototype-pollution keys (`__proto__`, `constructor`, `prototype`), writes into null-prototype objects (`Object.create(null)`), and caps recursion depth (`32`).
- **Device identity (`src/account-security.js`):** `deviceId` requires cryptographically strong generation (`crypto.randomUUID` or `crypto.getRandomValues` — no `Math.random()` fallback) and enforces `/^[A-Za-z0-9._:-]{1,128}$/` on both local storage reads and `trusted_devices` arrays.
- **Anti-tamper save repair (`src/progress.js`):** `parseAndRepairProgress` validates balance against `totalEarned`, validates every pending chest slot against `manifest.population`, minimum tier, and reward table bounds, sanitizes `granted` payloads via `parseGranted`, and preserves permanent cosmetics + keepsakes via `preservePermanentCosmetics`.
- **Static security headers (`public/_headers`):** Ships `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Cross-Origin-Resource-Policy: same-origin`, and HSTS. Frame-denial headers are intentionally omitted so sandboxed previews can embed the app.

For vulnerability disclosure, see [`SECURITY.md`](../SECURITY.md).

_Documentation updated December 7, 2026._
