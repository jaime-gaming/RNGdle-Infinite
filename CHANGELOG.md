# Changelog

The complete player-facing release history is maintained in
[`src/changelog.js`](src/changelog.js) and rendered on the game's
[Changelog page](https://rngdle-infinite.jaime-gaming.com/changelog).
Historical entries are preserved as published; they are not a specification of
current event rules. See [`docs/README.md`](docs/README.md) for current
technical and gameplay documentation.

## v0.7 (2027-01-03)

- Add **Shop → Chests** (`/shop/chests`): five rarity vaults (Common, Rare, Epic, Mythic, GODLY) rendered in the native Shop card style, plus a dedicated **Odds & rewards** subpage (`/shop/chests/odds`) detailing per-slot rarity odds, tier reward tables, and exclusive vault auras.
- Opening a chest enters a dedicated full-screen vault view themed to the active color theme and chest rarity, with individually clickable slots rolling real numbers at or above the chest's rarity (`createScoreTable` / `drawForMinTier` in `src/roll.worker.js`), displaying numbers and rarity only (no badges, skills, or companions applied).
- Add balanced universal tier-keyed reward tables (`0.84–0.88` EV ratio, direct EP under `0.71`), five permanent vault auras (`chest-brass`, `chest-sapphire`, `chest-amethyst`, `chest-sunfire`, `chest-sovereign`), banked free chest support (`state.chests.banked`), and atomic reload-safe `pendingChest` persistence.
- Retire **RNGmas 2026** and **New Year's Eve 2026** active gameplay, UI, sandboxes, and unused `three` dependency while preserving earned cosmetics, companion skins, `Frostfall (keepsake)` theme, legacy winter history rows (`winter-daily`, `winter-ornament`, `advent-claim`, `winter-cabin`, `winter-reward`, `winter-market`, `winter-exchange`, `golem-smash`, `golem-reward`), and internal `events["rngmas-2026"]` participation markers.
- Retire Battle Pass Season 2 (_RNGmas 2026_) and launch **Battle Pass Season 3 (_Chests, Chests, Chests!_)** (`2027-01-03` → `2027-01-30` UTC, golden-orange `#ff9f1c` accent & optional seasonal theme): permanent auras `pass-zero-mark` (_Vault Latch_, Free 10) and `pass-silver-thread` (_Gilded Seam_, Premium 20), free **Common Chests** at Level 30 (Free & Premium), and **1 Common Chest per 500 overflow BPEP** past Level 30.
- Upgrade save compression to **`rngvault4:`** (columnar binary roll encoding + raw avatar bytes + `deflateSync` + Base85, backward compatible with `rngvault3:`/`rngvault2:`/`rngvault1:`/plain JSON) and raise `HISTORY_LIMIT` from `12,500` to **`20,000`** (`HISTORY_WARNING = 17,500`). Add compact feed rows, expanded bulk-delete presets (`500`, `2,500`, `5,000`, all unprotected), `"chest-open"` under the Shop filter, and correct the bookmark tooltip to `BOOKMARK_LIMIT` (`25`).
- Harden `CL302` cloud sync handling: persist local write timestamps in `localStorage` (`rngdle-cloud-write-at-v1`) alongside monotonic tracking, cap clock-skewed server cooldown waits to `2,000 ms`, record every writer across saves/profiles/renames/avatars, cache verified profile reservations per session, retry transient transaction codes and a single recent-write clock-skew `permission-denied`, clear overlapping debounce timers in `flush()`, skip dirty re-sync immediately after reconciliation, and stay in `saving` state during automatic retries.
- Fix and polish **Task Skip** and UI bugs: fix missing `passBoostById` import in `Tasks.jsx`, fix `boughtSkip` off-by-one hold cap (`3` max), track swapped `isPeak` task progress from zero via `swap.peak`, prefer swapping to a different metric, disable skipping when a cadence pool is exhausted, show incoming task title & 5-day window count, add `Buy Skip` link & `Escape`/tab cleanup, fix undefined `RNGMAS_TEMPORARY_THEMES` theme reload bug and `notify({ kind })` in `src/main.jsx`, and fix `chest-reveal-slot` overflow calculation in `src/progress.js`.
- Restore `Frostfall (keepsake)` selection in `AppearanceMenu`, guard Battle Pass receipt repair by season ID, preserve permanent `rngmas` keepsakes and `events` inside `preservePermanentCosmetics`, forward `Retry-After` on 429 in `src/game-api.js`, block prototype-pollution keys and cap depth in `src/save-codec.js`, enforce CSPRNG and validation on `deviceId` in `src/account-security.js`, and add `/pass*` `no-cache` in `public/_headers`.
- Reorganize technical docs under `docs/` (`README.md`, `architecture.md`, `gameplay-and-economy.md`, `cloud-and-security.md`, `releasing.md`).

## Historical v0.6.1 development notes

### Christmas village expansion

- Add eleven contiguous mini-event gatherings and eight four-day rotating commissions alongside the five weekly chapters and Advent calendar.
- Add ingredient collections, adjacent-digit ribbon work, odd delivery routes, divisible-by-three bell routes, zero hunts, a Christmas feast and New Year farewell.
- Add Now & next / Full calendar views, ingredient stamps and expiring event claims to the Tasks ready counter.
- Rework event presentation around evergreen, cranberry ribbon, brass trim, warm lights and animated ornaments, with opaque panels and reduced-motion support.
- Award bounded Snowcoins and banked boosts; refund 10 Snowcoins on the four-parcel gift-drive claim. Reduce triple Surge/Overdrive bundle prices to 40/55, retaining historical 60/90 receipts.
- Add a reproducible seasonal balance audit and regression tests for every new activity, rotation boundaries, claim persistence, mobile and reduced motion.

## Event Tasks, solid surfaces and seasonal companions

- Move all RNGmas missions, live activities and weekly claims to Tasks → RNGmas; keep calendar, rewards, market and exchange in Shop.
- Make seasonal content surfaces opaque and keep disabled controls readable.
- Redraw Lantern Moth and Parcel Kit; add Holly Corvid and Snow Owl skins to timed gatherings, for five winter companion skins total.
- Disable Christmas mode outside December 1–January 2 UTC, guard settings changes, and remove seasonal effects at the exact boundary without reloading.

## Winter layout and reward correction

- Raise bookmarks to 25, with ten initially visible on profiles and expandable pins.
- Replace the long event stack with section navigation and focused mission/schedule/reward views, based on historical RNGween organization.
- Offer eight event auras and three illustrated companion skins; use boosts instead of surplus mission auras. Preserve previously earned rewards.
- Restore the Christmas switch icon and make the Legacy notice explain gameplay closure and the save-transfer check directly.
- Extend profile Firestore rules to validate up to 25 pins (not deployed here).

## Development branch notes — archived

### Previous changelog header note

This branch retains the `v0.6.1` identifier. These notes do not claim a production
deployment, new tag or new published release.

- RNGmas, Frostfall and the winter pass launch December 1 UTC and end January 2.
  The event has five different weekly activities and daily-only advent claims.
- Golem damage uses the visible main roll number, not the retired multiplier
  mechanic. Only the first chapter is Golem Smash.
- The market and EP-to-Snowcoin exchange open in different weeks. Their one-time
  purchases, conversion limits and chapter rewards persist with the save.
- Chapters are expandable zones. Christmas mode is in Appearance → TEMPORAL,
  independent of color theme, with responsive scenery and reduced-motion support.
- Cloud fallback/recovery and maintenance draw paths are hardened. An expired
  maintenance window no longer remains active solely because of stale flags.
- Launch preparation adds three special tasks, four scheduled live activities and
  ten more event cosmetics. Christmas mode is reduced to its name and switch.
- The GitHub Pages Legacy build shows a countdown to December 1 at 00:00 Madrid,
  then replaces gameplay with closure/migration information and a private backup
  utility. The current root-domain game continues.
- Repository onboarding, contribution guidance, security reporting and
  third-party license notices are documented without changing the code license.

Current event design context is in [`AGENTS.md`](AGENTS.md).

## November 28 readiness review

- Unify notice/dialog, Tasks, Shop, winter pass and aura previews under one opaque Christmas-village style and shared headers.
- Add read-only pre-launch event browsing, explicit reward sources and claim windows, a shared event guide and second-by-second countdowns.
- Wake seasonal and global Tasks clocks on exact daily/chapter/gathering UTC boundaries, not a later polling tick; use the game clock for default Advent and chapter action timestamps.
- Improve the first six Advent EP rewards with a bounded 37,500 EP increase, preserving all earlier claimed receipts and preventing reclaims.
- Add dedicated November 28/opening/handover/reward-persistence checks and an operator checklist distinguishing the release, UTC event opening and Madrid Legacy shutdown.
