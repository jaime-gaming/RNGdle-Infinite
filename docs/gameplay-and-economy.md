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
| Common Chest | `chest-common` |    165,000 | Common+  |   989,887 |          0.627 |           0.514 |
| Rare Chest   | `chest-rare`   |    480,000 | Rare+    |   249,970 |          0.602 |           0.527 |
| Epic Chest   | `chest-epic`   |    950,000 | Epic+    |   100,000 |          0.564 |           0.501 |
| Mythic Chest | `chest-mythic` |  3,200,000 | Mythic+  |    10,000 |          0.569 |           0.523 |
| Godly Chest  | `chest-godly`  |  6,000,000 | Godly    |     2,075 |          0.556 |           0.510 |

### Season 3 Battle Pass chests (pass-only, non-purchasable)

| Chest               | ID                | Ref value (EP) | Min tier | Pool size | Total EV ratio | Direct EP ratio |
| ------------------- | ----------------- | -------------: | -------- | --------: | -------------: | --------------: |
| Season 3 Chest      | `chest-s3-common` |        165,000 | Common+  |   989,887 |          0.656 |           0.482 |
| Season 3 Rare Chest | `chest-s3-rare`   |        480,000 | Rare+    |   249,970 |          0.627 |           0.513 |
| Season 3 Epic Chest | `chest-s3-epic`   |        950,000 | Epic+    |   100,000 |          0.569 |           0.497 |

### Rules and guarantees

- **Single 6-digit number across six manual wheels:** Each chest opens immediately in a full-screen `100dvh` stage with six vertical rectangular digit columns mounted directly on the chest body. Opening is strictly manual (no `"Spin all"` button), showing an inactivity `"Click!"` nudge on the next reel and shifting the stage background with both chest rarity and phase (plus a distinct rotating-crest animation for seasonal chests and muteable Web Audio effects in `src/chest-audio.js`). Each column reveals **one digit** (`0–9`, padded with leading zeros; `1,000,000` displays `10` in wheel 1) to form **one rolled number**.
- **Season 3 Chest 4-click rarity upgrade:** Every Battle Pass chest stop displays `Season 3 Chest`. Claiming it opens a full-screen 4-click stage (`pendingChestUpgrade`, pre-generated on claim to prevent save-scumming) that can upgrade **only the chest's rarity** (`Common → Rare` `16%`/click, `Rare → Epic` `18%`/click; overall `49.79%` Common, `36.60%` Rare, `13.61%` Epic) — never the rolled number.
- **Persistent pity protection:** Separate `shop` and `seasonal` counters persist in `progress.chests.pity`: non-EP special pity (`6` shop / `5` seasonal), soft aura weight boost `×1.6` (starting at `14` shop / `10` seasonal), and guaranteed aura/companion hard pity (`20` shop / `14` seasonal) when the rolled tier table contains one.
- **Normal online roll drops:** Normal online rolls can drop rare free banked **Shop chests** (`0.45%` total: Common `0.28%`, Rare `0.10%`, Epic `0.045%`, Mythic `0.018%`, Godly `0.007%`) and, while a Battle Pass season is active, that season's chests (`+0.20%` total: Common `0.13%`, Rare `0.05%`, Epic `0.02%`; `0.65%` combined). Offline rolls never drop chests.
- **Numbers and rarity only:** Chest draws evaluate **only** the rolled number, its scoring-table rarity tier, and the single granted reward. Badges, skills, and companions never apply or unlock from chest rolls, and main roll stats/cooldowns are untouched.
- **Separate Shop & seasonal reward tables:** Shop chests roll from `CHEST_REWARD_TABLES` (`common` through `godly`) and drop EP, Vault Cache EP, Battle Pass BPEP (`65 EP` per BPEP off-season), banked boosts (`boost-spark`, `boost-surge`, `boost-overdrive`), Task Skip tokens (duplicate EP at cap of 4), bonus banked Shop chests, unowned companions, all **26 permanent regular Shop auras**, and five exclusive Shop chest auras (`chest-brass`, `chest-sapphire`, `chest-amethyst`, `chest-sunfire`, `chest-sovereign`). Seasonal chests roll from `SEASONAL_REWARD_TABLES[seasonId]` and can drop the **active season's Battle Pass auras** (`pass-zero-mark` and `pass-silver-thread` in Season 3) plus bonus seasonal chests.
- **Economy protection:** Every chest stays below `1.0` expected value (`0.556–0.627` Shop, `0.569–0.656` Season 3), chest payouts never pad rebirth `cycleEarnedEP`, and `history-tally.js` counts `chest-open` strictly under `spent`.
- **Atomic persistence:** `chest-buy` deducts EP (or consumes 1 banked chest; rejects buying any `shopAvailable === false` chest) and commits `{ number, tier, digits, revealed: [false×6], reward, granted: null }` into `progress.pendingChest`. `chest-reveal-slot` flips one digit idempotently and credits `granted` exactly once when the 6th digit locks in. `chest-complete` requires all six digits revealed, clears `pendingChest`, increments `progress.chests`, and logs one `chest-open` row. Legacy 6-slot saves/history rows remain parseable. Rebirths, prestige, rollback, and fresh starts are blocked while a chest is open.

## Rebirth ladder (`src/rebirth.js`)

Rebirth becomes visible at `20%` badge discovery (`49` of `242` badges) and adds `+3%` permanent banked EP per Rebirth (`REBIRTH_BONUS_PER_REBIRTH = 0.03`):

- R1: `25%` (`61` badges) / `1,250,000 EP`
- R2: `30%` (`73` badges) / `2,800,000 EP`
- R3: `35%` (`85` badges) / `5,500,000 EP`
- R4: `40%` (`97` badges) / `9,500,000 EP`
- R5: `44%` (`107` badges) / `14,500,000 EP`
- R6: `48%` (`117` badges) / `22,000,000 EP`
- Ultra-Rebirth: `50%` (`121` badges) / `30,000,000 EP` · Rollback: `65%` (`158` badges) / `60,000,000 EP`

## Task Skips (`src/tasks.js`)

- Price: `250,000 EP` (`task-skip` in Shop → More; also droppable from Rare–Mythic chest slots).
- Purchase cadence: `1` purchase every `18 hours`, up to `3` purchases inside any rolling `4-day` window, up to `4` held at once.
- Swap cadence: independent `15-minute` cooldown per list (`daily` and `weekly`).

## Battle Pass — Season 3 (_Chests, Chests, Chests!_)

- **Window:** January 3, 2027 00:00 UTC → January 30, 2027 00:00 UTC (`season-3`, golden-orange accent `#ff9f1c`, optional seasonal theme enabled).
- **Track:** 30 levels (`500 BPEP` per level, `15,000 BPEP` total), optional EP-only premium unlock (`2,000,000 EP`). Ten non-purchasable seasonal chest stops across the track (**Free:** L6, L14 & L30 Season 3 Chest, L22 Season 3 Rare Chest; **Premium:** L4, L16 & L30 Season 3 Chest, L12 & L27 Season 3 Rare Chest, L24 Season 3 Epic Chest), plus `1` free **Season 3 Chest** every `500` overflow BPEP past Level 30 (preserved across Rebirth). Seasonal chests rotate each season via `SEASONAL_CHESTS_BY_SEASON` and can drop the active season's special pass auras (`pass-zero-mark` and `pass-silver-thread`).
- **Cosmetics:** Unified overflowing ornament frames and SVG inlays in `src/components/VaultAura.jsx` + `src/vault-auras.css` — `pass-zero-mark` (_Vault Latch_, Free 10) and `pass-silver-thread` (_Gilded Seam_, Premium 20), shared with all five exclusive Shop chest auras.
- **Odds & rewards:** Stacked probability/reward-mix charts, live aura previews, tier tables, vault auras, Season 3 pass chests and regular Shop aura pools are published at `/shop/chests/odds`.
- **Retired seasons:** Season 1 (_First Light_) and Season 2 (_RNGmas 2026_) are retired; `RETIRED_SEASON_ENDS` keeps archive boundaries intact and previously earned cosmetics remain permanent and equippable.

## Retired event compatibility

Parse-only retirement modules preserve earned cosmetics, history rows, and keepsakes without rendering active event UI:

- `src/rngween.js`, `src/rngween-limited.js`, `src/rngween-legacy.js`
- `src/black-friday.js`
- `src/rngmas.js` (keeps permanent winter auras, companion skins in `src/winter-companions.js`, `Frostfall (keepsake)` theme via `src/frostfall-keepsake.css`, legacy winter history rows, and internal `events["rngmas-2026"]` participation marker). New rolls do not stamp new `rngmas-2026` entries.

_Documentation updated January 3, 2027._
