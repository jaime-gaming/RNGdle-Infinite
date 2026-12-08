# Changelog

The complete player-facing release history is maintained in
[`src/changelog.js`](src/changelog.js) and rendered on the game's
[Changelog page](https://rngdle-infinite.jaime-gaming.com/changelog).
Historical entries are preserved as published; they are not a specification of
current event rules. See [`docs/README.md`](docs/README.md) for current
technical and gameplay documentation.

## v0.7 (2027-01-03)

- Add **Shop → Chests** (`/shop/chests`): five purchasable rarity chests (Common `175k`, Rare `500k`, Epic `1.1M`, Mythic `3.0M`, Godly `6.5M` EP) in the native Shop card style, a strip for banked non-purchasable seasonal pass chests, and an **Odds & rewards** subpage (`/shop/chests/odds`) with scope toggle (`Shop chests` / `Season 3 pass chests`), stacked rarity and reward-mix charts, live aura previews, tier reward tables, exclusive chest auras, and regular Shop aura pools.
- Opening a chest enters a dedicated full-screen stage where **six vertical rectangular digit wheels** sit directly on the chest body. Each wheel spins and locks **one single digit** (`0–9`, or `10` on wheel 1 for `1,000,000`) to build **one unique rolled number**. Once all six digits settle, clicking **Unlock chest** triggers a multi-stage suspense reveal (`charging` → `rumbling` → `bursting` → `rewarded`, honoring `prefers-reduced-motion`). Draws use numbers and rarity only (no badges, skills, or companions applied).
- Balance tier-keyed reward tables smoothly below `1.0` EV (`0.610` → `0.545` total / `0.516–0.554` direct EP for Shop chests; `0.600` → `0.564` total / `0.476–0.536` direct EP for Season 3 pass chests; `<= 0.67` including internal streak protection and post-level-30 BPEP overflow chains), scope companion drops by tier (`CHEST_PET_POOLS`), align `BOOST_EV_EP` (`80k`/`125k`/`180k`) and `SKIP_EV_EP` (`75k`), keep streak protection strictly internal (no UI indicators), and allow normal online rolls to drop rare free banked Shop chests (`0.45%` total: `0.30%`/`0.095%`/`0.038%`/`0.012%`/`0.005%`) plus active-season Battle Pass chests (`+0.20%` total: `0.14%`/`0.045%`/`0.015%`; `0.65%` combined in season, offline excluded).
- Add manual **Unlock chest** confirmation after the 6th digit locks in, an inactivity **`"Click!"`** prompt, dynamic background by rarity and phase, tall unsquashed chest proportions inside `100dvh`, and distinct seasonal crest/sweep opening animation. Keep gameplay audio strictly limited to notification chimes (`src/notifications.js`).
- Unify Season 3 Battle Pass chest track stops and post-Level-30 overflow chests (`chest-s3-upgradable`) into a persistent, anti-save-scum **4-click rarity forge stage** (`ChestUpgrade.jsx`) featuring a `Common → Rare → Epic` rarity ladder and 4 interactive strike seals (`Common → Rare` `15%`/click, `Rare → Epic` `16%`/click — upgrading only chest rarity, never the rolled number; final distribution `52.20%` Common, `36.20%` Rare, `11.60%` Epic). Fix the seasonal chest claim screen crash (`dismissToast` / `ErrorBoundary` `errorReference` import) and light-mode ink tokens.
- Add **light-mode aura contrast fixes** across dark-surface Vault/RNGmas/RNGween/Blackout auras and pale light auras, refine `[data-pass-theme]` card overrides so layout wrappers stay transparent while `.info-box` and `.status-banner` keep their semantic tints, fix `<ChestArt>` tier colors in `/shop/chests/odds`, and map proper icons & category tags to all 8 new task metrics (`uncommon`, `even`, `odd`, `lucky7`, `doubles`, `round`, `midpoint`, `chests`).
- Compact **Activity / History**: collapse consecutive offline rolls into expandable summary batches, slim task/purchase/boost/pass/drop entries to 1-line rows, and add quick category cleanup (`Offline rolls`, `Task & shop logs`) archiving removed totals while preserving bookmarks.
- Add verified **historical event profile markers** (`@event:[RNGween2026,RNGmas2026,BlackFriday2026]` inline pills in bio with quick-insert chips **and** toggleable badges beside the username, strictly verified against real special-event participation — Battle Pass seasons excluded), **Cloud Account Discord integration** (sharing rolls directly using your RNGdle profile name without requiring a Discord username, plus an optional Cloud-gated Discord username badge), and an optional Cloudflare Worker **Discord webhook roll-sharing endpoint** (`GET /api/discord/status`, `POST /api/discord/share` using `DISCORD_WEBHOOK_URL` secret, Firebase ID token auth, 30s rate limit, `allowed_mentions: { parse: [] }`, plus cached status detection and zero-error clipboard fallback when unconfigured).
- Expand and rebalance the **Task board** (`36` daily / `38` weekly tasks across `25` metrics, adding `uncommon`, `even`, `odd`, `lucky7`, `doubles`, `round`, `midpoint` and `chests`), raise completion bonuses (`125k` daily / `650k` weekly), and tame heavy weekly outliers (`weekly-trash-40` `40→6`, `weekly-mythic-20` `20→10`, `weekly-mythic` `6→4`, `weekly-pets-3` `3→2`).
- Fit the full-screen chest opening animation into **`100dvh`** with upgraded reels, lock glint, suspense implosion rings, double shockwaves, 18 sparks and reward sheen; optimize mobile layout ergonomics and rendering (`src/mobile.css`, `src/mobile-tabbar.css`); tighten Changelog spacing; and update **Terms of Service** and **Privacy & Rights** for v0.7 (`Last updated 3 January 2027.`).
- Overhaul all seven chest and Season 3 pass auras (`Vault Latch`, `Gilded Seam`, `Brass Latch`, `Vault Sapphire`, `Relic Amethyst`, `Gilded Sunfire`, `Sovereign Crown`) into unified overflowing ornament frames with custom SVG inlays and live ambient animations (`src/components/VaultAura.jsx` + `src/vault-auras.css`).
- Retire **RNGmas 2026**, **New Year's Eve 2026**, and the **`Frostfall (keepsake)`** theme while preserving earned cosmetics (including the `rngmas-frost` Frostbound aura), companion skins, legacy winter history rows (`winter-daily`, `winter-ornament`, `advent-claim`, `winter-cabin`, `winter-reward`, `winter-market`, `winter-exchange`, `golem-smash`, `golem-reward`), and internal `events["rngmas-2026"]` participation markers.
- Retire Battle Pass Season 2 (_RNGmas 2026_) and launch **Battle Pass Season 3 (_Chests, Chests, Chests!_)** (`2027-01-03` → `2027-01-30` UTC, golden-orange `#ff9f1c` accent & optional seasonal theme): `pass-zero-mark` (_Vault Latch_, Free 10) and `pass-silver-thread` (_Gilded Seam_, Premium 20), 10 non-purchasable season-exclusive chest stops (`chest-s3-common`, `chest-s3-rare`, `chest-s3-epic`, with `Upgradable Season 3 Chest` at Level 30) that can also drop this season's pass auras, direct open/upgrade buttons for banked seasonal chests on `/pass`, and **1 Upgradable Season 3 Chest per 500 overflow BPEP** past Level 30 (data-driven per season via `SEASONAL_UPGRADABLE_CHESTS_BY_SEASON`).
- Rework the **Rebirth ladder** for a steeper, more rewarding early climb (`REBIRTH_VISIBLE_AT = 49` badges / `20%`, R1 `25%` / `1,250,000 EP`, R2 `30%` / `2,800,000 EP`, R3 `35%` / `5,500,000 EP`, R4 `40%` / `9,500,000 EP`, R5 `44%` / `14,500,000 EP`, R6 `48%` / `22,000,000 EP`, `+3%` permanent banked EP per Rebirth) and rework **Task Skip** cooldowns (`18h` buy interval, `3` per `4-day` rolling window, `4` held max, independent `15m` swap cooldown per cadence).
- Upgrade save compression to **`rngvault4:`** (columnar binary roll encoding + raw avatar bytes + `deflateSync` + Base85, backward compatible with `rngvault3:`/`rngvault2:`/`rngvault1:`/plain JSON) and raise `HISTORY_LIMIT` from `12,500` to **`20,000`** (`HISTORY_WARNING = 17,500`). Add compact feed rows, expanded bulk-delete presets (`500`, `2,500`, `5,000`, all unprotected), `"chest-open"` under the Shop filter, and correct the bookmark tooltip to `BOOKMARK_LIMIT` (`25`).
- Add local **multi-device Cloud roll timestamp arbitration** (`src/roll-arbiter.js`): when concurrent online rolls arrive inside the same cooldown window on a Cloud account, the earliest valid timestamp wins and stays saved (with backwards/future clock-skew protection, deterministic tie-breaking, recovery backup in Settings, offline/multi-draw/Flywheel exemptions, and same-browser multi-tab roll lease locking via `localStorage` + `BroadcastChannel`).
- Fix **theme persistence** end-to-end: CSP-safe pre-paint loader (`public/theme-init.js`), synchronous `rng-theme` writes with `sessionStorage`/cookie fallback, cross-tab `storage` sync, dynamic `<meta name="theme-color">`, `AppearanceMenu` blur-before-click fix, and `#ff9f1c` `--pass-accent` fallback.
- Harden `CL302` cloud sync handling: persist local write timestamps in `localStorage` (`rngdle-cloud-write-at-v1`) alongside monotonic tracking, cap clock-skewed server cooldown waits to `2,000 ms`, record every writer across saves/profiles/renames/avatars, cache verified profile reservations per session, retry transient transaction codes and a single recent-write clock-skew `permission-denied`, clear overlapping debounce timers in `flush()`, skip dirty re-sync immediately after reconciliation, and stay in `saving` state during automatic retries.
- Fix and polish **Task Skip** and UI bugs: fix missing `passBoostById` import in `Tasks.jsx`, fix `boughtSkip` off-by-one hold cap (`3` max), track swapped `isPeak` task progress from zero via `swap.peak`, prefer swapping to a different metric, disable skipping when a cadence pool is exhausted, show incoming task title & 5-day window count, add `Buy Skip` link & `Escape`/tab cleanup, fix undefined `RNGMAS_TEMPORARY_THEMES` theme reload bug and `notify({ kind })` in `src/main.jsx`, and fix `chest-reveal-slot` overflow calculation in `src/progress.js`.
- Guard Battle Pass receipt repair by season ID, preserve permanent `rngmas` cosmetics and `events` inside `preservePermanentCosmetics`, forward `Retry-After` on 429 in `src/game-api.js`, block prototype-pollution keys and cap depth in `src/save-codec.js`, enforce CSPRNG and validation on `deviceId` in `src/account-security.js`, and add `/pass*` `no-cache` in `public/_headers`.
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

_Documentation updated January 3, 2027._
