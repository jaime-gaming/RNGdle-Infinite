# AGENTS.md

Project contributor context for RNGdle Infinite. Read this before changing
anything. The player-facing overview and cloud setup are in `README.md`.

## Project overview

A React + Vite browser game. Players roll a uniformly random whole number from
0 to 1,000,000, score EP from its digit patterns, collect badges, and spend EP
on companions, skills, tasks, rebirths and cosmetics. A Cloudflare Worker with
static assets serves the Vite build from `dist/` at the custom-domain root.

Saving gameplay progress requires an account or a named local profile. A
visitor without one may preview a roll, but that result is ephemeral: it must
never be committed, credited, queued for later, or imported when an account or
profile is created. Tell the visitor, “Hey! You need an account to keep this
progress,” and offer account creation. When a build is configured, Firebase
Authentication provides Google and email/password sign-in, and Cloud Firestore
stores one compressed progress snapshot at `player_saves/{uid}`. Builds that
cannot reach Cloud keep an explicit local-profile path: `src/auth-gate.js`
decides whether persistent play is allowed and `playGateCopy` supplies the
reason shown on the blocked page. A profile is named before any save exists;
there is no anonymous progress flow. The configured Firebase project is
`rngdle-infinite-jg`; its public Web config is in `.env.production` for
production builds and `.env.example` for local setup. Firestore rules—not API-key
secrecy—protect each user's save. The old Supabase project and
its data are not used or migrated by this app; leave them untouched. Do not use
or change the connected “Better Discovery” project, and never put a Firebase
service-account key in client code or a `VITE_` variable.

RNGween 2026 gameplay and its seasonal interface have retired. Old permanent
aura ownership, Hexbound, attendance timestamps and `rngween-*` history are
still part of the save contract. Do not remove those records or reintroduce
event progression/UI. The old RNGween changelog entry is historical and stays.

Black Friday 2026 is retired. `src/black-friday.js` keeps only the limited
`blackout-2026` aura, its family and the `progress.blackFriday` save record
(`{ id, spent, stamps, skinEarned }`); there is no sale UI, pricing or branding
left. `sale-reward` history rows stay parseable and visible.

RNGmas 2026 and New Year's Eve 2026 are retired (as of `v0.7`, 3 January 2027).
`src/rngmas.js` is parse-only: active advent doors, weekly activities, golem
smash, snow decorations, NYE hourly multipliers, Gift Cabin, winter sandboxes,
the `Frostfall (keepsake)` theme, and the unused `three` dependency are removed.
Earned permanent winter auras (including `rngmas-frost`), companion skins
(`src/winter-companions.js`), legacy winter history rows
(`winter-daily`, `winter-ornament`, `advent-claim`, `winter-cabin`,
`winter-reward`, `winter-market`, `winter-exchange`, `golem-smash`,
`golem-reward`), `progress.rngmas` receipts and internal `events["rngmas-2026"]`
participation markers remain part of the save contract and survive every reset.
New rolls never stamp `events["rngmas-2026"]`.

Dev builds honour
`VITE_GAME_PREVIEW_AT` (a UTC epoch in milliseconds) to shift the shared game
clock for previews; production ignores that variable, and Playwright forces it
off so date-sensitive tests remain deterministic. `.env.test` and
`.env.development` both leave the clock at `0` (the real calendar day).
`src/preview-seed.js` seeds local synthetic accounts strictly under
`import.meta.env.DEV` and must never enter production `dist/` bundles.

Browsing never needs an account. `cloudGameAccess` may refuse persistent play,
but Shop, Pass, Tasks, Badges and History still render for a visitor with no
save. For `account-required`, Generate shows an uncommitted preview roll and
states that an account is needed to keep progress; provide an account-creation
action without replacing the roll screen. Preview results never enter the save,
activity history, rewards, cooldown or recovery flow, and must be discarded
when the visitor creates/signs in to an account. Other refusal reasons keep
their specific gate copy. `tools/render-sim/app-shell.mjs` asserts the shell is
never reduced to the gate.

A repeated notice is one card with a counter, capped at `REPEAT_LIMIT`. Keep
retry loops quiet and bounded: anything that reschedules itself must keep its
timer in a ref, clear it on cleanup, and stop after a fixed number of attempts
(`PASS_SWITCH_RETRIES`).

Audio is strictly limited to user-controlled notification sounds
(`src/notifications.js`). Do not add gameplay, chest, or upgrade sound effects.

Special & Limiteds banners and wardrobe filters appear only when the save owns
an event aura. Aura cards have a rarity preview. Moving reveal digits are
lighter than landed digits using opacity only, without adding backgrounds,
borders, underlines or other decorations. Keep new event/vault aura art built
in code: hand-drawn marks in `game-icons.jsx`, SVG ornaments (`VaultAura.jsx`,
`RngmasAura.jsx`), CSS keyframes and a reduced-motion path for each.

The Battle Pass (`src/battle-pass.js`) uses individually configured season
end dates or durations. Only launched seasons are listed; a successor requires
an explicit code update, and the interface must not reveal its name or date in
advance. **Season 3 (`season-3`, _Chests, Chests, Chests!_)** runs from
**January 3, 2027 to January 30, 2027 at 00:00 UTC** (`#ff9f1c`, opt-in site-wide
`season-3-pass` theme via `public/theme-init.js`). Seasons 1 (_First Light_)
and 2 (_RNGmas 2026_) are retired (`RETIRED_SEASON_ENDS`). Every pass mission —
daily, weekly and season milestones — is listed on the Tasks page in its own
section; `/pass` keeps the reward track and banked seasonal chest launchers.
BPEP advances the pass (`30` levels × `500 BPEP` = `15,000 BPEP`) and is not a
shop wallet. Past level 30, every `500` overflow BPEP grants `1` free banked
**Season 3 Chest** (`chest-s3-common`). Every track chest stop displays
`Season 3 Chest` and opens a full-screen 4-click rarity upgrade stage
(`ChestUpgrade.jsx`, same vault chest with 6 small decorative digit slots) that
can upgrade **only chest rarity** (`Common → Rare → Epic`), never the rolled
number. The optional premium track is bought with EP (`2,000,000 EP`), never
real money. Boost windows run one at a time and queue behind each other
(`boostWindows`, `activateBoost`, `BOOST_QUEUE_LIMIT`). Charges, banked chests
and overflow survive season change, Rebirth, Prestige, Rollback and Fresh Start.
Reward tracks are visible, each reward claims once, and earned rewards deliver
automatically when a season closes. `progress.battlePass` survives Rebirth,
Prestige, Rollback and Fresh Start. Pass auras (`Vault Latch`, `Gilded Seam`)
and previously earned companion variants stay permanent once claimed.
`rebirthKeptPurchases` in `src/rebirth.js` mirrors the reducer's keep rule (aura
or `passReward`). Badge gates round up over `BADGE_TOTAL`, so each rung prints
the exact badge count beside the round share (`badgeGatePercent`). Only rolls
fund a cycle gate.

Original project material is licensed under CC BY-NC 4.0; third-party assets
and dependencies retain their own licenses and notices. See `LICENSE` and
`THIRD_PARTY_NOTICES.md`.

## Architecture

- **One reducer owns progress.** `applyProgress(state, action)` in
  `src/progress.js` validates and returns save changes. Components dispatch
  actions through `src/use-progress.js`; do not mutate progress in a component.
- **A roll is committed before animation.** The reducer stores `pendingRoll`
  before the UI reveals it, then `complete` settles it. Reloading during a
  reveal resumes the same result; it must never reroll or credit twice.
- **Scoring is data, not UI code.** Badge values and ranks come from prepared
  tables in `public/data/` (generated by `tools/prepare-game-data.mjs`). Do not
  hand-edit those tables. Each table is served as raw bytes at a
  content-hashed `.bin` path listed in `src/data/game-index.json`, hashed with
  SHA-256 on arrival; `src/load-index.js` still accepts the older
  `gzip-base64` JSON envelope while a deploy is rolling out. Never reintroduce
  base64 or `Content-Encoding: gzip` on those files: both undo the one-pass
  decode, and the cache headers assume an immutable hash name.
- **First load is EP-only.** The worker answers `init` as soon as the scoring
  table is in memory; the larger badge grid downloads alongside and is joined
  before the first roll. Do not make the loading screen wait on anything else
  (account, Cloud, badge bytes); `tests/loading-screen.spec.js` enforces it.
- **Repair saves instead of losing them.** `parseAndRepairProgress` keeps valid
  data, records repairs and backs up original bytes. New fields need a default
  in `emptyProgress()`, defensive parsing, and a malformed-save test.
- **Compressed primary saves.** `writeDeviceSave` always writes the bounded
  `rngvault4:` deflate, columnar-roll, compact-key, Base85 envelope (older
  `rngvault3:`/`rngvault2:`/`rngvault1:` and plain JSON saves remain readable);
  a failed write leaves the previous save untouched. Always read via
  `parseProgress`/`parseAndRepairProgress` (or decode with `unpackVaultSave` for
  raw JSON consumers). Never delete history, recovery slots or owner markers to
  fit a new save. The activity log keeps `20,000` entries and warns at `17,500`.
  Rebirth markers, bookmarked rolls (`25` max) and event records are protected
  from cap pruning and bulk deletion.
- **Cloud save precedence is deliberate.** On first Firebase sign-in, import an
  unowned local save only when that user's Firestore document is missing. Never
  copy a save marked as belonging to another auth user. Reconcile durable game
  progress, not file size, log length, timestamps, preferences or auxiliary
  records:
  - **Same game-profile ID: resolve automatically.** A later reset generation
    wins first (`freshStarts`, `rollbacks`, `ultraRebirths`, then `rebirths`).
    Within the same generation, strict durable-progress dominance wins; mixed
    progress uses `saveProgressScore` across EP, rolls, unlocks/cosmetics, Pass
    progress, event rewards and other retained game progress. For an exact score
    tie, keep local-only preferences when durable progress is equal; when the
    durable progress is mixed, keep the current online copy for a stable
    cross-device result. Never ask the player to choose between same-profile
    copies solely because the values are mixed or reset generations differ.
  - **Different game-profile IDs: ask.** When both copies have profile IDs and
    they differ, require confirmation even if one looks empty or has less
    progress. Never merge profiles or transfer one profile's cosmetics to the
    other. A candidate with no profile ID is not a competing profile.
  - **A copy this device already synced continues automatically.** After every
    successful reconciliation, `writeCloudSyncMark` stores that account's
    document fingerprint, profile ID and alias in local storage. An unchanged
    online document is a known continuation, not a competing branch; the local
    copy can upload normal progress or adopt the online copy when it is ahead.
    A local authoritative restore still takes precedence. Without a matching
    mark, apply the same profile-ID, reset-generation and progress-score rules.
  - **An unsettled roll is not missing progress.** A roll still pending online
    that this device has already settled must not count as the online copy being
    ahead.
  - **Invalidate stale profile choices.** A changed _online_ copy invalidates
    a pending cross-profile choice; a local copy that merely advanced during the
    review may still be selected if it remains the same profile. Preserve an
    explicit player's selection when they confirm which different profile to
    keep.
  - **`profile_id` has two scopes.** The owner pointer (`public_profile_owners`)
    and the name claim are keyed by the public name, and the owner's
    `profile_id` repeats that key; the settings document and the claim's
    `profile_id` hold the game profile id. Rules tie the two scopes together by
    comparing the claim with the settings, never with the owner. Comparing them
    made every public publish and public read fail with `permission-denied`.
  - **Rebinding a profile unpublishes its alias.** Rules require the private
    save, the name claim and the owner pointer to describe one game profile, so
    a resolution that switches the account to a different game profile must
    clear `public_profile_id`/`public_profile_enabled` and delete the alias
    documents in the same transaction. Never point an existing public alias at
    different progress.

  Reconcile in a Firestore transaction. Before a competing copy is displaced,
  persist it to the separate local cloud-recovery slot; routine continuation of
  the same sync-marked save is not a conflict. Keep the rolling local save and
  vault active. Signing out keeps local progress; deleting the game save removes
  its Firestore document, not the Firebase auth identity.

- **Link sign-in providers, don't fork saves.** Email/password users can sign
  in directly. Google users must add a password after Google authentication;
  link Email/Password to the same Firebase UID before enabling gameplay or cloud
  sync. Use Firebase credential linking, never create another UID or merge its
  save. If an email account already exists, the player signs in with that method
  first and connects Google from the same authenticated account.
- **Cloud security is database-enforced.** `firestore.rules` restricts each
  private save to its Firebase UID. Public profile summaries contain no UID and
  exist only after explicit opt-in; a private ownership map ties each alias to
  its save, and direct reads are allowed only while consent remains enabled.
  Collection listing is denied, and opt-out, rename and account deletion remove
  the summary and ownership map with the corresponding save update. Publish
  those rules in the configured Firebase project before enabling cloud play.
  Browser config in `.env.production` and `.env.example` is public; never put
  service-account credentials in source or build output.
- **UTC for calendar labels.** Daily/weekly task periods use UTC (`Date.UTC`,
  `getUTC*`, `timeZone: "UTC"`). Gameplay timers use `gameNow()` in
  `src/game-clock.js`; `Date.now()` is for non-gating timestamps. The active
  date-gated system is the individually scheduled Battle Pass
  (`src/battle-pass.js`). Retired event markers remain parse-only.
- **Routes are client paths.** `src/router.js` owns paths such as `/shop/auras`
  and `/profile/<username>`. The Worker serves the app at the domain root; its `assets.not_found_handling: single-page-application` serves
  `index.html` for direct route loads, and `public/_headers` keeps HTML and the
  update manifest fresh while allowing long-lived caching for hashed bundles.

## Legacy save data that must remain readable

- `tasks.rngween` is parsed only to restore aura receipts; it is not an active
  task collection.
- `rngweenLimited` keeps the permanent aura and Hexbound ownership receipts;
  currency, temporary purchases and retired gameplay state are discarded.
- `events` stores attendance timestamps. Retired event markers (`rngween-2026`, `black-friday-2026`, `rngmas-2026`) remain parse-only and verify profile event tags in `src/event-badges.js` (`RNGween2026`, `BlackFriday2026`, `RNGmas2026`; Battle Pass seasons are not event badges). Attendance survives every reset, including Fresh Start.
- `rngween-*` activity rows stay parseable, visible in history and included in
  historical totals. Their event modules, shops and actions are retired.
- `preservePermanentCosmetics` protects owned cosmetics when same-profile
  local/cloud snapshots are reconciled. Different profiles never inherit each
  other's cosmetics.
- `blackFriday` records (`{ id, spent, stamps, skinEarned }`) keep the sale-day
  EP total; stamps are always derived from it (`stampsForSpend`), so a
  hand-edited card cannot invent any. The limited skin also lives in `owned`
  like any permanent cosmetic. Junk or foreign records are repaired to an
  empty one.
- `sale-reward` activity rows stay parseable and visible in history; they carry
  no EP and never count as spending.
- `rngmas` records (`{ id, claimed, ornaments, finale,
golems, snowcoins, snowcoinsEarned, snowcoinsExchanged, marketPurchases }`)
  keep the advent doors opened, the ornament-track receipts, the Christmas Day
  star and each golem's damage, strikes and defeat.
  Rewards are always re-derived from the record (`rngmasRewardIds`), so a
  hand-edited save cannot invent a calendar aura or a keepsake ticket. The
  Golden Ticket is a keepsake id, not a shop product: `owned` accepts it only
  so the wardrobe can show it. Junk or foreign records are repaired to an
  empty one.
- `advent-claim`, `golem-smash` and `golem-reward` activity rows stay parseable
  and visible in history.
- `battlePass` keeps the current season, BPEP, premium flag, claimed rewards,
  mission tallies and a bounded archive. `pass-reward`, `pass-mission` and
  `pass-upgrade` activity rows stay parseable and visible in history.

## Firebase setup and implementation

- Copy `.env.example` to ignored `.env.local` for local development. Production
  builds use the public Web config in `.env.production`. The four
  `VITE_FIREBASE_*` values are not secrets; never put a service-account JSON/key
  in the browser build.
- Enable Email/Password and Google in Firebase Authentication; Google is
  already enabled for `rngdle-infinite-jg`. Add
  `rngdle-infinite.jaime-gaming.com` and `localhost` to authorized domains.
  This Firebase Console change is required before cloud sign-in works on the
  custom host; it is separate from the Cloudflare Worker/DNS setup. Create
  Firestore in a European location and publish `firestore.rules` before testing
  cloud saves.
- App Check and reCAPTCHA Enterprise are intentionally disabled in the
  client to protect the free quota. `.env.production` carries no site key and
  `src/firebase.js` never imports `firebase/app-check`. Firestore rules remain
  the security boundary. Do not reintroduce per-request attestation; a visible
  CAPTCHA, if ever needed, must be limited to sign-in only.
- Saves use one Firestore document per UID at `player_saves/{uid}`. The JSON
  snapshot is compressed with the vault codec; the client rejects payloads over
  900,000 bytes, matching the Firestore rule and leaving room below its 1 MiB
  document limit. Rules are the security boundary.
- `src/firebase.js` creates the app/Auth/Firestore clients;
  `src/use-firebase-auth.js` handles email/password, Google popup/redirect and
  required password linking after Google sign-in; `src/cloud-save.js` owns
  Firestore CRUD, progress comparison, and ownership/cache/recovery markers;
  `src/use-progress.js` coordinates the local save with transactional
  reconciliation. Do not initialize Analytics unless explicitly requested.
- **The loading screen stays quiet until a wait becomes long.**
  `src/components/LoadingScreen.jsx` renders one small grey circle; after six
  seconds it adds only `wait for it...`. Header, status notice and footer stay
  visible, while roll controls and banners do not appear. States that need a
  player decision (conflict, load error, offline, maintenance) still show the
  normal interface. The local save is read and persisted before any cloud
  request, and written again on a failed load, so waiting never costs local
  progress.
- Cloud loading gates progress actions for an authenticated user. On a load
  error, retain local data and require an explicit retry before changing the
  save. On sync failure, retain local progress, mark it dirty and offer retry.
  Never replace a conflicted version unless its recovery copy was persisted.
- The app starts with Firebase as a new provider; it does not migrate accounts
  or saves from the archived Supabase project. Never merge different game
  profile IDs that both hold progress; surface the mismatch and let the player
  choose one complete save. For the same profile, compare durable game
  progress—not file size, timestamps, history length or preferences. A device's
  own already-synced copy continues automatically (see the sync mark), and
  equal or empty copies never ask; an untrusted different reset generation or
  mixed progress still requires the player's choice. Unowned local progress may
  be imported when the cloud document is missing, and a save owned by another
  auth user is never a candidate.

## Security and UI baseline

- `public/_headers` sets `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `Cross-Origin-Opener-Policy`,
  `Cross-Origin-Resource-Policy` and HSTS. Do not add frame-ancestor or
  `X-Frame-Options` denial headers: the game is shown in preview iframes.
- Every `target="_blank"` link uses `rel="noopener noreferrer"`.
- The loader is a small, grey circle inside `<main aria-busy>`; the header,
  status notice and footer stay visible. A long wait adds only `wait for it...`.
- `src/cloud-quota.js` pauses Firestore reads and writes for 15 minutes after
  `resource-exhausted` or another quota signal. Local play stays available, the
  save stays dirty, and cloud work resumes automatically after the cooldown or
  on an explicit retry. The reconcile debounce is 10 seconds, not a tight loop.
- Status notices poll every 60 seconds and also on focus, visibility and
  reconnection. The banner is a normal-flow sibling between the header and
  `main`, so the interface shifts down instead of being covered.

## Source map

| Path                                             | Responsibility                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `src/main.jsx`                                   | App shell, routes, roll wiring and account/profile presentation.                    |
| `src/progress.js`                                | Save format, migrations, repair, reducer and legacy receipt parsing.                |
| `src/use-progress.js`                            | Local persistence and transactional cloud reconciliation.                           |
| `src/firebase.js`, `src/use-firebase-auth.js`    | Firebase clients, email/Google auth and provider linking.                           |
| `src/cloud-save.js`                              | Firestore CRUD, save comparison and browser ownership/cache/recovery.               |
| `firestore.rules`                                | Per-UID Firestore access policy.                                                    |
| `src/roll.worker.js`, `src/random.js`            | Worker-based roll scoring and random source.                                        |
| `src/badges.js`, `src/infinite-badges.js`        | Badge definitions, families and metadata.                                           |
| `src/pets.js`, `src/skills.js`, `src/rebirth.js` | Companions, skills, rebirth, prestige and rollback rules.                           |
| `src/tasks.js`, `src/history-tally.js`           | Daily/weekly tasks and historical profile totals.                                   |
| `src/shop-data.js`                               | Products, shelves, aura families and timing upgrades.                               |
| `src/chests.js`, `src/chests.css`                | Shop & seasonal chest tables, drops, tier pet pools and full-screen vault styles.   |
| `src/event-badges.js`, `src/discord-webhook.js`  | Verified historical event markers and Cloud-gated Discord webhook sharing client.   |
| `src/discord-api.js`, `src/roll-arbiter.js`      | Worker Discord webhook endpoints and multi-device Cloud roll timestamp arbitration. |
| `src/rngmas.js`, `src/winter-companions.js`      | Parse-only retired RNGmas compatibility and permanent winter auras/companion skins. |
| `src/rngmas-auras.css`, `src/vault-auras.css`    | Winter aura art and unified Vault/Season 3 overflowing aura frames.                 |
| `src/changelog.js`, `src/app-update.js`          | Release notes, unseen-version marker and update identity.                           |
| `src/components/`                                | Game, account and profile UI.                                                       |
| `src/*.css`                                      | Feature styles; `src/mobile.css` is loaded last.                                    |
| `tests/`                                         | Playwright specs; `tests/helpers/` contains shared test setup.                      |
| `tools/`                                         | Worker builds and smoke tests, data preparation and audits.                         |
| `wrangler.jsonc`                                 | Cloudflare Worker name, `dist/` static assets, SPA fallback, custom domain.         |
| `public/_headers`                                | Update-safe static caching and security headers on the Worker.                      |
| `wrangler.jsonc`                                 | Worker bindings, route, observability and deployment configuration.                 |
| `media/`                                         | README screenshots generated by `tools/screenshots.mjs`.                            |

## Commands

```sh
npm install
npm run dev              # configured Firebase dev build on 0.0.0.0:5173
npm run dev:test -- --port 5174 # local-only mode for tests/screenshots
npm test                 # Playwright suite (starts dev:test on port 5174)
npx playwright test tests/roll.spec.js
npm run build            # production build into dist/ for Cloudflare Workers
npm run test:worker      # smoke-test the Worker artifact and SPA routes locally
npm run verify:cloud     # Cloud Accounts simulation against firestore.rules
npm run test:render      # mount the app shell plus offline overlay and profile privacy in Node
npm run deploy:worker    # build and deploy the Worker (production is guarded)
npm run audit:economy    # price ladder and roll-distribution audit
npm run format           # Prettier over src, tests, root configs and README
```

For local cloud development, copy `.env.example` to `.env.local`. Local
gameplay and tests should also work with no Firebase development variables;
the checked-in `.env.production` is used only for production builds.

`npm run verify:cloud` needs no Firebase: it runs real app sessions on simulated
devices that share a fake Firestore which evaluates every commit against a model
of `firestore.rules`. The model must be kept in sync; it is not an emulator or
proof that a deployed Firebase project accepts a write.
It covers the first upload, a second device adopting the online save, both-way
sync, a stale device never overwriting newer progress, publishing, unpublishing
and the two-profile conflict. `tools/cloud-sync-sim/public-profile.mjs` then
checks the enable path alone: a healthy account, a full 25-bookmark profile
(without truncation), an account whose name was never reserved (it must be claimed before publishing) and a name another account
owns (it must stay private and report a conflict).

`npm run test:render` bundles the app shell, the offline overlay and the profile
privacy control with esbuild and renders them over `happy-dom`, so a component
that fails to render (an undefined identifier in a hook, for example) fails
without a downloaded browser. Playwright stays the end-to-end check, but it
cannot catch an error that only appears at runtime, so run `test:render` after
touching `src/main.jsx`, `src/use-progress.js` or the overlay.

The pass season switch must stay independent of Cloud readiness. It is local
arithmetic over the save and the clock: `src/main.jsx` no longer waits for
`cloud.ready`, and `src/use-progress.js` exempts `initialize-pass-season` from
the cloud-gate guard. A stalled sign-in or an unverified device must never pin
the Pass page to a closed season.

That exemption is narrow on purpose. The switch still refuses when the device
copy cannot be read, because it grants EP and cosmetics; writing those onto a
stale copy would overwrite the disk. It also still fails when the new state
cannot be saved. Refusing and retrying is the safe outcome, granting is not.
`tools/render-sim/pass-season-switch.mjs` mounts the real `useProgress` with a
stale season-1 save and asserts the switch, the archive entry, that the new
rewards are not pre-claimed, and that an unreadable copy is refused with the
save left exactly as it was.

Carrying `battlePass.claimed` across a season change is a bug, not a fix: claim
keys are `track-level` and identical in every season, so a carried list marks the
whole new track as already claimed. Repeats stay safe because
`grantPassReward` pays `repeatEP` for a cosmetic the player already owns.

Nothing in the pass may be pinned to one season's index. A temporary theme may
be opted out of by the season's configuration; otherwise `passTemporaryThemes`
builds it from the live season identity. Accents come from `--season-accent`,
and `data-pass-theme` styles an offered theme. Do not add a hardcoded season
index check to hide a theme.

The Settings wardrobe is a preview of owned looks only. It lists what
`progress.owned` already holds, renders each look on a sample number box, and
lets the player equip one. It must never name, price or preview an unowned
aura: no catalogue, no locked placeholders, no "not owned" copy. Use the game's
own surface/border/`--green` tokens so it reads as part of the shop, not a
separate tool.

A Google sign-in connected by redirect reloads the page, so its result cannot
return to the caller. `linkWithRedirect` records a one-shot notice through
`writeLinkNotice`, `getRedirectResult` confirms the `link` operation type and
`CloudAccount` reports it with `readLinkNotice`. Keep that path working: without
it the panel silently looks unchanged after a successful link.

Throttling follows the standard header. `jsonResponse` in `src/edge-worker.js`
and `src/game-session.js` adds `Retry-After` to a 429 with `retryAfterMs`, and
`retryAfterHeaderMs` in `src/game-authority-client.js` reads it back, so the Roll
button holds even when the body carries no usable hint. Only an integer number
of seconds or a real HTTP date is accepted; `Date.parse` alone is too eager.

Re-run `verify:cloud` after changing `src/cloud-save.js`,
`src/use-progress.js` or `firestore.rules`; it is the only automated check of the
rules/contract pair, because Firebase itself is never reached from CI.

Playwright uses `CHROMIUM_PATH` when provided. Some environments need
`--no-sandbox`; `playwright.config.js` already passes the flag for a supplied
Chromium binary. Keep realistic reveal/cooldown timing in tests; set a longer
test timeout rather than changing game timers.

Battle Pass seasons gate active availability by UTC date. Specs that assert
season boundaries or rewards pin the virtual clock (`page.clock.install()` or
`gameNow` overrides) and must never depend on the real calendar date.

## Product rules

- **Honest rolls.** Skills may change draw count or the kept number, but never
  the scoring table, badge values or rank. Wallet multipliers affect banked EP
  only.
- **Companions do not alter the roll.** They multiply EP. Trail and Drift use
  their own independent random sample.
- **Rollback** stays hidden until three prestiges, starts from 0 EP and can be
  repeated. Prestige and Rollback reset the ladder; only the documented
  permanent bonuses and surplus bank survive.
- **Fresh start** is offered after three prestiges. It keeps the profile,
  permanent auras and a keepsake row; run-bound progress resets.
- **Profile cards are one-way exports.** `src/profile-card.js` reads old token
  formats and encodes the current format. A card/link must never overwrite a
  game save.
- **Aura finish.** New aura definitions need a `swatch`; the shared finish in
  `src/number-box.css` uses it. Keep bespoke aura art intact.
- **Tiers** come from `src/data/game-index.json` and the generator in
  `tools/prepare-game-data.mjs`. Updating tiers touches progress/history
  validation, presentation and pinned tests.
- **Profile URLs** use `/profile/<username>`; bare `/profile` is the guest or
  account setup page. The profile logo is uploaded by clicking its picture.
- **History remains valuable.** The log keeps `20,000` entries and warns at
  `17,500`. Automatic caps and bulk deletion preserve rebirth markers, bookmarked
  rolls (`25` max) and event receipts; removed roll totals stay archived. Fresh
  Start retains event receipts while clearing ordinary history.
- **Presentation settings do not affect odds, EP, prices or timings.** Offline
  rolls pay EP and enter history; skills charge online only.
- **Offline Roller pays on its own screen.** `src/components/OfflineRewards.jsx`
  is a full-screen modal `<dialog>` (portal + `useModalDialog`); it must not go
  back to an in-page card, because the roll view and ads kept painting
  underneath it. Its accessible name stays `Offline rewards`, a running batch
  cannot be dismissed halfway, and closing it dispatches `offline-dismiss`
  (`status.retry()` when that fails).
- **Public sharing never fails silently.** `reserveCloudProfileName` repairs an
  account whose settings never claimed its name; `setPublicProfileVisibility`
  reports the conflict, the publish failure and the rules/network error as text.
  Do not disable the privacy button for an unreserved name: that state is
  recoverable and the player must see the result of the click.
- **English copy and formatting.** Use `formatEP`/`toLocaleString("en-US")`;
  do not let browser locale leak into player-facing numbers.

If a request conflicts with one of these save/security contracts, stop and ask
rather than guessing.

## Economy and content

- Companion prices/multipliers: `src/pets.js`; skills and stall rotation:
  `src/skills.js`; rebirth rules: `src/rebirth.js`; products/timing upgrades:
  `src/shop-data.js`; tasks: `src/tasks.js`; Battle Pass: `src/battle-pass.js`.
- Run `npm run audit:economy` after changing economy values. Check that nothing
  becomes free or unreachable and the ladder still climbs.
- Badge data comes from `src/badges.js` and `src/infinite-badges.js`; artwork
  is vendored by `tools/vendor-emoji.mjs`.
- Mobile Playwright specs use 390×844; the phone breakpoint is 760px.

## Publishing and versioning

- Cloudflare **Workers** (static assets, no script) serves the root-domain Vite
  build from `dist/`. `wrangler.jsonc` holds the Worker name, the assets
  directory, the `single-page-application` fallback and the
  `rngdle-infinite.jaime-gaming.com` custom domain; `npm run deploy:worker`
  builds and deploys it. A hostname can belong to only one Cloudflare service,
  so the old Pages project must not keep that custom domain. Never claim the
  live domain is updated until the deploy, DNS and HTTPS are verified
  independently.
- `npm run deploy:worker` builds and deploys the Worker `rngdle-infinite` with
  `wrangler deploy`, which also claims the custom domain. Deploying the
  production branch `main` requires the explicit `CF_ALLOW_PRODUCTION=true`
  opt-in. `-- --dry-run` builds and validates without uploading. Do not run a
  live deploy without the user's instruction.
- After a hosting change, run `npm run build` and `npm run test:worker`. The
  Worker smoke test exercises root assets, headers, direct client routes, the
  version manifest and (when Chromium is available) local gameplay; it does not
  verify Cloudflare settings, DNS, Firebase authorized domains, or a production
  deployment.
- `src/app-update.js` tracks the internal label for the reload-until-updated
  flow. The current label is exactly `v0.7fix0`; do not change it
  until the next session or an explicit user request. Public release notes
  live in `src/changelog.js` and keep historical entries.
- Work on the session branch; do not push to `main` directly. Do not open a PR
  until the user asks. Use `gh` for PRs and checks.
- **Merge with GitHub's squash merge, never a merge commit or a rebase**, and
  name the squashed commit after the release it publishes: `v0.5.2 bug fix 2`
  when the merge carries bug fixes (the number matches the internal `fixN`
  label), otherwise just `v0.5.2` or, for a new minor line, `v0.6`. Merge only
  when the branch is verified: `npm run build`, `npm run test:worker`,
  `npm run verify:cloud`, the Playwright suite and `prettier --check`.
- A change to `firestore.rules` only takes effect after
  `npm run deploy:rules`. Say so explicitly in the merge summary; the app cannot
  deploy rules for the user, and the client must stay compatible with the rules
  that are actually deployed.

## Style

- Prettier is the formatter. Format files changed by a task.
- Source, tests, comments and generated output are English only; leave no
  Spanish strings or copy.
- Only event-retirement markers such as `RETIREMENT` or `DELETE EVENT` may
  remain as comments. Remove comments that narrate or describe code, CSS or
  markup; keep the code self-explanatory.
- Player-facing copy should be plain and friendly.

## Required Git workflow

- Always finish completed changes with a commit and push to the session branch.
- Keep commit messages free of `Co-authored-by` trailers and AI-attribution
  metadata; do not add them when creating or amending a commit. Do not rewrite
  existing history solely to remove an existing trailer without the user's
  explicit request.
- After a requested merge succeeds, delete the merged remote branch (use `gh pr merge <number> --squash --delete-branch`). Never switch branches or delete the active checkout; respect session branch restrictions.

- **Bug fixes never rewrite release notes.** Preserve all existing `src/changelog.js` entries verbatim during a bug fix. Record implementation/QA notes separately. Presentation-only capitalization is fine; add release notes only for an explicitly requested new release.

## v0.7 status summary (2027-01-03)

- **Chests (`src/chests.js`, `src/components/{ChestOpening,ChestUpgrade,ChestsShelf,ChestOddsPage,ChestArt}.jsx`, `src/chests.css`):** Five compact rarity vaults (`chest-common` `175k`, `chest-rare` `500k`, `chest-epic` `1.1M`, `chest-mythic` `3.0M`, `chest-godly` `6.5M` EP) bought with EP in **Shop → Chests** (`/shop/chests`), plus non-purchasable seasonal pass chests (`chest-s3-common`, `chest-s3-rare`, `chest-s3-epic`, `chest-s3-upgradable`) and full odds charts at `/shop/chests/odds`. Opening enters a silent `100dvh` full-screen stage with **six vertical digit wheels** forming **one rolled number**, pausing at a manual **Unlock chest** button before a multi-stage suspense reveal (`charging` → `rumbling` → `bursting` → `rewarded`) and granting **one reward** (numbers and rarity only; inactivity `"Click!"` nudge). Claiming a Battle Pass `Season 3 Chest` or opening an `Upgradable Season 3 Chest` enters the silent 4-click rarity forge (`ChestUpgrade.jsx`) with a `Common → Rare → Epic` ladder and 4 strike seals, upgrading only chest rarity (`Common → Rare` `15%`, `Rare → Epic` `16%`; `52.20%`/`36.20%`/`11.60%`). Companion drops use tier-scoped `CHEST_PET_POOLS`; internal streak protection persists strictly behind the scenes (never displayed in UI); normal online rolls can drop chests (`0.45%` shop + `0.20%` seasonal = `0.65%` combined; offline excluded). Base EV ratios are `0.610` → `0.545` (Shop) and `0.600` → `0.564` (Season 3). `pendingChest` and `pendingChestUpgrade` commit atomically; payouts never pad `cycleEarnedEP`; `history-tally.js` counts `chest-open` strictly in `spent`.
- **RNGmas 2026 & NYE 2026 retirement (`src/rngmas.js`):** Active gameplay, decorations, sandboxes, New Year's Eve multiplier, `Frostfall (keepsake)` theme, and unused `three` package are removed. Parse-only `src/rngmas.js` preserves earned permanent auras (including `rngmas-frost`), companion skins (`src/winter-companions.js`), legacy winter history rows, and internal-only `events["rngmas-2026"]`. New rolls do not stamp `events["rngmas-2026"]`.
- **Battle Pass Season 3 (_Chests, Chests, Chests!_, `src/battle-pass.js`):** Active `2027-01-03` → `2027-01-30` UTC (`#ff9f1c`, optional global `season-3-pass` theme via `public/theme-init.js`) with `pass-zero-mark` (_Vault Latch_, free 10), `pass-silver-thread` (_Gilded Seam_, premium 20), 10 upgradable `Season 3 Chest` track stops, and `1` `Upgradable Season 3 Chest` (`chest-s3-upgradable`) per `500` overflow BPEP past level 30. Seasons 1 (_First Light_) and 2 (_RNGmas 2026_) are retired (`RETIRED_SEASON_ENDS`). `passRewardsFor` always resolves to the live season; `parseAndRepairProgress` guards receipt repair by `seasonId`.
- **Profiles, verified event markers & Cloud Discord sharing (`src/event-badges.js`, `src/discord-api.js`, `src/discord-webhook.js`):** Verified historical special-event markers (`RNGween2026`, `BlackFriday2026`, `RNGmas2026` only — no Battle Pass season badges) render as inline `@event:[...]` bio pills and toggleable username badges. Discord profile badges and direct roll sharing require a signed-in Cloud Account (sharing uses your RNGdle profile name without requiring a Discord username; optional Worker webhook endpoints `GET /api/discord/status` and `POST /api/discord/share` fall back to zero-error clipboard sharing when unconfigured).
- **Tasks, History, Saves & Audio:** `36` daily / `38` weekly tasks across `25` metrics (`125k`/`650k` bonuses); `20,000`-entry history (`rngvault4:`, `17,500` warning) with collapsible offline batches, slim log rows, and category cleanup; `src/roll-arbiter.js` multi-device Cloud roll arbitration; audio strictly limited to notification sounds (`src/notifications.js`).
- **Docs (`docs/`):** Structured technical documentation lives in `docs/README.md`, `docs/architecture.md`, `docs/gameplay-and-economy.md`, `docs/cloud-and-security.md`, and `docs/releasing.md`.

## Integrated Cloud fallback patch

Vite reads `currentInternalVersion()` rather than a separate hard-coded label.
`release:check` supports both the release label and `fixN` labels.
No deployment is implied by a successful local build or a pushed branch.

Transient Cloud outages may use normal local rolls automatically. The allowlist
in `allowsLocalFallback` accepts actual numeric HTTP 0 or 500–599 only. Server
restrictions, account changes, insecure requests and cooldown decisions must not
activate the fallback. Outage marks are account/profile scoped, defensively
parsed, and written only after the replacement roll is saved. Retire the old
Cloud request ID only after that local commit; failed saves retain their retry ID.

Recovery probes stop at 40 attempts. A fresh validated status check (including
on reload or explicit retry) can heal an exhausted session. Failed HTTP responses
and unknown security states cannot mark Cloud recovered. Recovery status must
also confirm a user-token Firestore save read (`saveChecked`), except for an
explicit restriction decision. Requests have 15-second
fetch timeouts. Late responses from an old account cannot update the active
account's security or commit a draw. Keep the ordinary Cloud-save reconciliation;
never merge two different profiles to hide a conflict.

`tools/render-sim/cloud-fallback-integrity.mjs` covers quota failure, restrictions,
exhausted-budget recovery and the actual hook timer boundary. Client tests reject
invalid timing, skills and error-envelope security changes while preserving the
request ID. Live binding/secret availability still needs a production check;
local tests cannot certify it.

## Incident alert forwarding

External incident alert forwarding is disabled. Error references, local notices
and local Worker logs remain available; do not restore an external provider or
add provider credentials without explicit approval.

## Cloud roll diagnosis and limitations

Cloud roll issuance and cooldowns are checked by the Worker and the per-user
Durable Object. Client-written progression is not a fully authoritative ledger.
The Worker needs `FIREBASE_PROJECT_ID`, the server-only
`FIREBASE_SERVICE_ACCOUNT_JSON` secret, and the `GAME_SESSIONS` binding and v1
migration. The service account accesses private enforcement records; the
player's ID token reads their own save. Never expose a service account key or
relax Firestore security to resolve an outage. Anonymous
`GET /api/game/status` now returns `401 sign-in-required` without checking
bindings, credentials, Firestore or a save; it proves only that the route
responds. It does not prove an authenticated roll succeeds. CL316 covers
service-account setup, CL317 the save read and CL318 a Worker dependency.
Sampling can omit errors. If restrictions are reviewed and cleared through
trusted administrative tooling, preserve the account cooldown and save.

## Operator checklist

Keep credentials out of source, client configuration, logs and chat. A local
`npm run check:service-account` check reads JSON from stdin and tests format,
not the deployed secret or IAM. For a live check, use a test account and confirm
sync, an authenticated Cloud roll, and recovery on a second device. An
anonymous `/api/game/status` response is only a route check.

Deploying the Worker or Firestore rules changes production and
requires approval. Validate the target account, branch and project first; run
the release checks and Worker dry run, then test the real service after deploy.
Sampling logs at 25% includes errors and does not enforce a daily volume cap.

Offline Roller only counts time while the game page is closed or left, not
while an open tab is hidden. Preserve committed offline batches and use Web
Locks across same-origin tabs to avoid awarding twice.

## Retired hosting & artwork rule

The closed old website and its shutdown screen are retired. Do not remove save
compatibility, prior event receipts, earned rewards, recovery slots or local
browser storage when removing retired hosting code. Do not add generated
image assets; create visual effects and artwork in code.

_Documentation updated January 3, 2027._
