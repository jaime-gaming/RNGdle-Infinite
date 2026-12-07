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
| GODLY    | 500,000 |      2,075 |  0.21% |

## Chests (`src/chests.js`)

Available in **Shop → Chests** (`/shop/chests`), bought solely with EP.

| Chest        | ID             | Price (EP) | Min tier | Pool size | Total EV ratio | Direct EP ratio |
| ------------ | -------------- | ---------: | -------- | --------: | -------------: | --------------: |
| Common Chest | `chest-common` |    165,000 | Common+  |   989,887 |          0.602 |           0.502 |
| Rare Chest   | `chest-rare`   |    480,000 | Rare+    |   249,970 |          0.601 |           0.486 |
| Epic Chest   | `chest-epic`   |    950,000 | Epic+    |   100,000 |          0.566 |           0.458 |
| Mythic Chest | `chest-mythic` |  3,200,000 | Mythic+  |    10,000 |          0.577 |           0.497 |
| GODLY Chest  | `chest-godly`  |  6,000,000 | GODLY    |     2,075 |          0.572 |           0.501 |

### Rules and guarantees

- **Six embedded vertical slot reels:** Each chest opens immediately in a full-screen vault where six vertical rectangular slot-machine windows sit directly inside the chest body. Clicking each slot spins its individual digits with staggered lock-in deceleration, articulated lid lift, light spill and burst animations (honoring `prefers-reduced-motion`).
- **Numbers and rarity only:** Chest slots display and evaluate **only** the rolled number, its corresponding scoring-table rarity tier, and the granted reward. Badges, skills, and companions never apply or unlock from chest rolls, and main roll stats/cooldowns are untouched.
- **Balanced reward pool:** Reward tables are keyed by the **rolled slot's tier** (`common` through `godly`) and award standard EP, Vault Cache EP jackpots, Battle Pass BPEP (falling back to `65 EP` per BPEP off-season), banked boost charges (`boost-spark`, `boost-surge`, `boost-overdrive`), Task Skip tokens (duplicate EP if holding the cap of 4), bonus banked chests (`chest-common`, `chest-rare`, `chest-epic`), unowned companions, all **26 permanent regular Shop auras** pooled across Rare–GODLY tiers (excluding retired/event-only auras), and five exclusive vault auras (`chest-brass`, `chest-sapphire`, `chest-amethyst`, `chest-sunfire`, `chest-sovereign`).
- **Economy protection:** Every chest stays tightly balanced below `1.0` expected value (`0.566–0.602` total, `0.458–0.502` direct EP), chest payouts never pad rebirth `cycleEarnedEP`, and `history-tally.js` counts `chest-open` strictly under `spent`.
- **Atomic persistence:** `chest-buy` deducts EP and commits all six pre-rolled slots into `progress.pendingChest`. `chest-reveal-slot` is strictly idempotent and resolves duplicate ownership against live state. `chest-complete` requires all six slots revealed, clears `pendingChest`, increments `progress.chests`, and logs one `chest-open` row. Rebirths, prestige, rollback, and fresh starts are blocked while a chest is open.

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
- **Track:** 30 levels (`500 BPEP` per level, `15,000 BPEP` total), optional EP-only premium unlock (`2,000,000 EP`). Ten chest stops across the track (**Free:** L6 Common, L14 Common, L22 Rare, L30 Common; **Premium:** L4 Common, L12 Rare, L16 Common, L24 Epic, L27 Rare, L30 Common), plus `1` free **Common Chest** every `500` overflow BPEP past Level 30 (preserved across Rebirth).
- **Cosmetics:** Full custom SVG/CSS reskins in `src/components/PassAura.jsx` — `pass-zero-mark` (_Vault Latch_, Free 10) and `pass-silver-thread` (_Gilded Seam_, Premium 20).
- **Odds & rewards:** Stacked probability/reward-mix charts, tier tables, vault auras and regular Shop aura pools are published at `/shop/chests/odds`.
- **Retired seasons:** Season 1 (_First Light_) and Season 2 (_RNGmas 2026_) are retired; `RETIRED_SEASON_ENDS` keeps archive boundaries intact and previously earned cosmetics remain permanent and equippable.

## Retired event compatibility

Parse-only retirement modules preserve earned cosmetics, history rows, and keepsakes without rendering active event UI:

- `src/rngween.js`, `src/rngween-limited.js`, `src/rngween-legacy.js`
- `src/black-friday.js`
- `src/rngmas.js` (keeps permanent winter auras, companion skins in `src/winter-companions.js`, `Frostfall (keepsake)` theme via `src/frostfall-keepsake.css`, legacy winter history rows, and internal `events["rngmas-2026"]` participation marker). New rolls do not stamp new `rngmas-2026` entries.

_Documentation updated January 3, 2027._
