# Gameplay & Economy

## Rarity tiers (`0` – `1,000,000`)

Every normal roll draws uniformly from `1,000,001` integers (`0` through `1,000,000`). No upgrade, skill, aura, or companion alters normal number odds.

| Tier     |  Min EP | Population |  Share |
| -------- | ------: | ---------: | -----: |
| Trash    |       0 |     10,114 |  1.01% |
| Common   |   2,087 |    489,889 | 48.99% |
| Uncommon |   5,802 |    250,028 | 25.00% |
| Rare     |  10,074 |    149,970 | 15.00% |
| Epic     |  22,293 |     50,003 |  5.00% |
| Anomaly  |  35,469 |     39,997 |  4.00% |
| Mythic   | 162,292 |      7,925 |  0.79% |
| Godly    | 500,000 |      2,075 |  0.21% |

## Chests (`src/chests.js`)

Shop chests live in **Shop → Chests** (`/shop/chests`) and are bought solely with EP. Seasonal Battle Pass chests are defined per season under `SEASONAL_CHESTS_BY_SEASON` and cannot be bought (`shopAvailable: false`).

### Shop chests

| Chest        | ID             | Price (EP) | Min tier | Pool size | Total EV ratio | Direct EP ratio |
| ------------ | -------------- | ---------: | -------- | --------: | -------------: | --------------: |
| Common Chest | `chest-common` |    175,000 | Common+  |   989,887 |          0.609 |           0.516 |
| Rare Chest   | `chest-rare`   |    500,000 | Rare+    |   249,970 |          0.605 |           0.554 |
| Epic Chest   | `chest-epic`   |  1,100,000 | Epic+    |   100,000 |          0.567 |           0.534 |
| Mythic Chest | `chest-mythic` |  3,000,000 | Mythic+  |    10,000 |          0.552 |           0.521 |
| Godly Chest  | `chest-godly`  |  6,500,000 | Godly    |     2,075 |          0.545 |           0.522 |

### Season 3 Battle Pass chests (pass-only, non-purchasable)

| Chest                     | ID                    | Ref value (EP) | Min tier | Pool size | Total EV ratio | Direct EP ratio |
| ------------------------- | --------------------- | -------------: | -------- | --------: | -------------: | --------------: |
| Season 3 Chest            | `chest-s3-common`     |        175,000 | Common+  |   989,887 |          0.598 |           0.475 |
| Season 3 Rare Chest       | `chest-s3-rare`       |        500,000 | Rare+    |   249,970 |          0.598 |           0.535 |
| Season 3 Epic Chest       | `chest-s3-epic`       |      1,100,000 | Epic+    |   100,000 |          0.559 |           0.524 |
| Upgradable Season 3 Chest | `chest-s3-upgradable` |        350,000 | Common+  |   989,887 |          0.669 |           0.592 |

### Rules and guarantees

- **Single 6-digit number across six manual wheels + manual suspense unlock:** Each chest opens immediately in a full-screen `100dvh` stage with six vertical rectangular digit columns mounted directly on the chest body. Opening is strictly manual (no `"Spin all"` button), showing an inactivity `"Click!"` nudge on the next reel and shifting the stage background with both chest rarity and phase (plus a distinct rotating-crest animation for seasonal chests). Each column reveals **one digit** (`0–9`, padded with leading zeros; `1,000,000` displays `10` in wheel 1) to form **one rolled number**. Once all six digits settle (`primed`), clicking **Unlock chest** triggers a multi-stage suspense reveal (`charging` → `rumbling` → `bursting` → `rewarded`, honoring `prefers-reduced-motion`). Chest opening and rarity upgrades are silent — only notification sounds (`src/notifications.js`) produce audio.
- **Season 3 Chest 4-click rarity forge:** Every Battle Pass chest track stop and post-level-30 overflow chest (`chest-s3-upgradable`) opens a full-screen 4-click rarity forge (`pendingChestUpgrade`, pre-generated on claim/open to prevent save-scumming) presenting a `Common → Rare → Epic` ladder and 4 interactive strike seals. Each click can upgrade **only the chest's rarity** (`Common → Rare` `15%`/click, `Rare → Epic` `16%`/click; overall `52.20%` Common, `36.20%` Rare, `11.60%` Epic) — never the rolled number.
- **Internal streak protection:** Behind-the-scenes streak protection persists in `progress.chests` without exposing any UI counters or indicators.
- **Normal online roll drops:** Normal online rolls can drop rare free banked **Shop chests** (`0.45%` total: Common `0.30%`, Rare `0.095%`, Epic `0.038%`, Mythic `0.012%`, Godly `0.005%`) and, while a Battle Pass season is active, that season's chests (`+0.20%` total: Common `0.14%`, Rare `0.045%`, Epic `0.015%`; `0.65%` combined). Offline rolls never drop chests.
- **Numbers and rarity only:** Chest draws evaluate **only** the rolled number, its scoring-table rarity tier, and the single granted reward. Badges, skills, and companions never apply or unlock from chest rolls, and main roll stats/cooldowns are untouched.
- **Tier-scoped companion pools (`CHEST_PET_POOLS`):** Companion drops draw from tier-matched pools prioritizing unowned pets (`epic`: Pebble–Snail; `anomaly`: Moss–Bee; `mythic`: Bee–Griffin; `godly`: Griffin–Dragonet) instead of a flat global pool.
- **Separate Shop & seasonal reward tables:** Shop chests roll from `CHEST_REWARD_TABLES` (`common` through `godly`) and drop EP, Vault Cache EP, Battle Pass BPEP (`65 EP` per BPEP off-season), banked boosts (`boost-spark` `80k`, `boost-surge` `125k`, `boost-overdrive` `180k` EV basis, max 2 charges), Task Skip tokens (`75k` EV basis, duplicate EP at cap of 4), bonus banked Shop chests, tier-scoped unowned companions, all **26 permanent regular Shop auras**, and five exclusive Shop chest auras (`chest-brass`, `chest-sapphire`, `chest-amethyst`, `chest-sunfire`, `chest-sovereign`). Seasonal chests roll from `SEASONAL_REWARD_TABLES[seasonId]` and can drop the **active season's Battle Pass auras** (`pass-zero-mark` and `pass-silver-thread` in Season 3) plus bonus seasonal chests.
- **Economy protection:** Every chest stays strictly below `1.0` expected value (`0.609` → `0.545` Shop; `0.598` → `0.559` Season 3 base, `0.669` upgradable), chest payouts never pad rebirth `cycleEarnedEP`, and `history-tally.js` counts `chest-open` strictly under `spent`.
- **Atomic persistence:** `chest-buy` deducts EP (or consumes 1 banked chest; rejects buying any `shopAvailable === false` chest) and commits `{ number, tier, digits, revealed: [false×6], reward, granted: null }` into `progress.pendingChest`. `chest-upgrade-start` consumes 1 banked `chest-s3-upgradable` and commits `pendingChestUpgrade` before transitioning via `chest-upgrade-complete` into `pendingChest`. `chest-reveal-slot` flips one digit idempotently and credits `granted` exactly once when the 6th digit locks in. `chest-complete` requires all six digits revealed, clears `pendingChest`, increments `progress.chests`, and logs one `chest-open` row. Legacy 6-slot saves/history rows remain parseable. Rebirths, prestige, rollback, and fresh starts are blocked while a chest is open.

## Rebirth ladder (`src/rebirth.js`)

Rebirth becomes visible at `20%` badge discovery (`49` of `242` badges) and adds `+3%` permanent banked EP per Rebirth (`REBIRTH_BONUS_PER_REBIRTH = 0.03`):

- R1: `25%` (`61` badges) / `1,250,000 EP`
- R2: `30%` (`73` badges) / `2,800,000 EP`
- R3: `35%` (`85` badges) / `5,500,000 EP`
- R4: `40%` (`97` badges) / `9,500,000 EP`
- R5: `44%` (`107` badges) / `14,500,000 EP`
- R6: `48%` (`117` badges) / `22,000,000 EP`
- Ultra-Rebirth: `50%` (`121` badges) / `30,000,000 EP` · Rollback: `65%` (`158` badges) / `60,000,000 EP`

## Tasks & Task Skips (`src/tasks.js`)

- Pools: `36` daily and `38` weekly tasks across `25` metrics (including `uncommon`, `even`, `odd`, `lucky7`, `doubles`, `round`, `midpoint`, and `chests`). Full-list bonuses: `125,000 EP` daily / `650,000 EP` weekly.
- Task Skip price: `250,000 EP` (`task-skip` in Shop → More; also droppable from chests).
- Purchase cadence: `1` purchase every `18 hours`, up to `3` purchases inside any rolling `4-day` window, up to `4` held at once.
- Swap cadence: independent `15-minute` cooldown per list (`daily` and `weekly`).

## Battle Pass — Season 3 (_Chests, Chests, Chests!_)

- **Window:** January 3, 2027 00:00 UTC → January 30, 2027 00:00 UTC (`season-3`, golden-orange accent `#ff9f1c`, optional site-wide seasonal theme enabled).
- **Track:** 30 levels (`500 BPEP` per level, `15,000 BPEP` total), optional EP-only premium unlock (`2,000,000 EP`). Ten upgradable **`Season 3 Chest`** stops across the track (**Free:** L6, L14, L22 & L30; **Premium:** L4, L12, L16, L24, L27 & L30), plus `1` **`Upgradable Season 3 Chest`** (`chest-s3-upgradable`) every `500` overflow BPEP past Level 30 (preserved across Rebirth). Every claimed track chest and banked overflow chest enters the 4-click rarity forge (`Common → Rare → Epic`). Seasonal chests rotate each season via `SEASONAL_CHESTS_BY_SEASON` / `SEASONAL_UPGRADABLE_CHESTS_BY_SEASON` and can drop the active season's special pass auras (`pass-zero-mark` and `pass-silver-thread`).
- **Cosmetics:** Unified overflowing ornament frames and SVG inlays in `src/components/VaultAura.jsx` + `src/vault-auras.css` — `pass-zero-mark` (_Vault Latch_, Free 10) and `pass-silver-thread` (_Gilded Seam_, Premium 20), shared with all five exclusive Shop chest auras.
- **Odds & rewards:** Stacked probability/reward-mix charts, live aura previews, tier tables, vault auras, Season 3 pass chests and regular Shop aura pools are published at `/shop/chests/odds`.
- **Retired seasons:** Season 1 (_First Light_) and Season 2 (_RNGmas 2026_) are retired; `RETIRED_SEASON_ENDS` keeps archive boundaries intact and previously earned cosmetics remain permanent and equippable.

## Verified event markers (`src/event-badges.js`)

Players who actually participated in retired special events may display verified markers both inline in profile bios (`@event:[RNGween2026,RNGmas2026,BlackFriday2026]`) and as compact badges beside their username (profile cards `CARD_VERSION = 4`). Only real special events (`RNGween2026`, `BlackFriday2026`, `RNGmas2026`) are offered — Battle Pass seasons are excluded. Unverified or unknown tags render as plain text or are dropped.

## Retired event compatibility

Parse-only retirement modules preserve earned cosmetics, history rows, and keepsakes without rendering active event UI:

- `src/rngween.js`, `src/rngween-limited.js`, `src/rngween-legacy.js`
- `src/black-friday.js`
- `src/rngmas.js` (keeps permanent winter auras including `rngmas-frost`, companion skins in `src/winter-companions.js`, legacy winter history rows, and internal `events["rngmas-2026"]` participation marker; the retired `Frostfall (keepsake)` theme is removed). New rolls do not stamp new `rngmas-2026` entries.

_Documentation updated January 3, 2027._
