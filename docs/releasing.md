# Releasing & Verification

## Version labels

Release identity is checked automatically by `node tools/release-version.mjs --check` (`npm run release:check`) and must match across:

- `package.json` (`"version": "0.7.0"`)
- `src/app-update.js` (`APP_INTERNAL_VERSION = "v0.7fix0"`)
- `AGENTS.md` (``The current label is exactly `v0.7fix0` ``)
- `tests/app-update.spec.js`
- `src/changelog.js` (public player-facing release notes — keep prior entries verbatim; also tested in `tests/pets-changelog.spec.js`)

Use `npm run release:bump` when advancing a `fixN` label during a bug-fix cycle.

## Verification commands

| Command                  | What it verifies                                                                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`          | Production Vite build (`dist/`)                                                                                                                          |
| `npm run test:worker`    | Cloudflare Worker smoke test (assets, headers, SPA routes, `/version.json`, and browser smoke when Chromium is installed)                                |
| `npm run verify:cloud`   | Offline Cloud sync reconciliation, conflict choice, restriction enforcement, and public profile simulation                                               |
| `npm run test:render`    | `happy-dom` React render suites (app shell, chests, RNGmas retirement, Battle Pass, wardrobe, season rollover, offline overlay, privacy, cloud fallback) |
| `npm run audit:economy`  | Population tier counts, shop price ratios, wallet skill stack, and cadence report                                                                        |
| `npm run verify:release` | Prettier formatting check + release version label consistency                                                                                            |
| `npm test`               | Full Playwright end-to-end suite (requires Chromium)                                                                                                     |

## Merging & deployment

- Squash-merge pull requests (`gh pr merge <number> --squash --delete-branch`), naming the commit after the release (e.g., `v0.7` or `v0.7 bug fix 1`).
- Deploying the Worker (`npm run deploy:worker`) or Firestore rules (`npm run deploy:rules`) is explicit and separate from merging. Whenever `firestore.rules` changes, note explicitly that `npm run deploy:rules` must be run for rules to take effect. To enable live Discord webhook roll sharing on the Worker, configure `wrangler secret put DISCORD_WEBHOOK_URL` (optional; when unset, clients gracefully copy formatted roll summaries to the clipboard).

_Documentation updated January 3, 2027._
