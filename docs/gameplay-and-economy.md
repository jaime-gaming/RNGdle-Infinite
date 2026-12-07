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
| Common Chest | `chest-common` |    125,000 | Common+  |   989,887 |          0.880 |           0.680 |
| Rare Chest   | `chest-rare`   |    375,000 | Rare+    |   249,970 |          0.855 |           0.626 |
| Epic Chest   | `chest-epic`   |    725,000 | Epic+    |   100,000 |          0.841 |           0.613 |
| Mythic Chest | `chest-mythic` |  2,400,000 | Mythic+  |    10,000 |          0.868 |           0.689 |
| GODLY Chest  | `chest-godly`  |  4,750,000 | GODLY    |     2,075 |          0.869 |           0.705 |

### Rules and guarantees

- **Six clickable slots:** Each chest opens immediately in a full-screen vault themed to the active color theme and chest rarity. Players click each rectangular slot individually to reveal its committed draw.
- **Numbers and rarity only:** Chest slots display and evaluate **only** the rolled number, its corresponding scoring-table rarity tier, and the granted reward. Badges, skills, and companions never apply or unlock from chest rolls, and main roll stats/cooldowns are untouched.
- **Balanced reward pool:** Reward tables are keyed by the **rolled slot's tier** (`common` through `godly`) and can award EP, Battle Pass BPEP (falling back to `100 EP` per BPEP off-season), banked boost charges (`boost-spark`, `boost-surge`, `boost-overdrive`), unowned companions (else duplicate EP), and five permanent vault auras (`chest-brass`, `chest-sapphire`, `chest-amethyst`, `chest-sunfire`, `chest-sovereign` under `Special & Limiteds → Vault Chests`, else duplicate EP).
- **Economy protection:** Every chest stays strictly under `1.0` expected value (`0.841–0.880` total, `0.613–0.705` direct EP), chest payouts never pad rebirth `cycleEarnedEP`, and `history-tally.js` counts `chest-open` strictly under `spent`.
- **Atomic persistence:** `chest-buy` deducts EP and commits all six pre-rolled slots into `progress.pendingChest`. `chest-reveal-slot` is strictly idempotent and resolves duplicate ownership against live state. `chest-complete` requires all six slots revealed, clears `pendingChest`, increments `progress.chests`, and logs one `chest-open` row. Rebirths, prestige, rollback, and fresh starts are blocked while a chest is open.

## Battle Pass — Season 3 (_Chests, Chests, Chests!_)

- **Window:** January 3, 2027 00:00 UTC → January 30, 2027 00:00 UTC (`season-3`, golden-orange accent `#ff9f1c`, optional seasonal theme enabled).
- **Track:** 30 levels (`500 BPEP` per level, `15,000 BPEP` total), optional EP-only premium unlock (`2,000,000 EP`). Both Level 30 tracks grant a free **Common Chest**, and every `500` overflow BPEP past Level 30 banks another free **Common Chest** (`state.chests.banked["chest-common"]`, preserved across Rebirth).
- **Cosmetics:** `pass-zero-mark` (_Vault Latch_, Free 10), `pass-silver-thread` (_Gilded Seam_, Premium 20).
- **Odds & rewards:** Full per-slot rarity probabilities, tier reward tables, and vault aura pools are published at `/shop/chests/odds`.
- **Retired seasons:** Season 1 (_First Light_) and Season 2 (_RNGmas 2026_) are retired; `RETIRED_SEASON_ENDS` keeps archive boundaries intact and previously earned cosmetics remain permanent and equippable.

## Retired event compatibility

Parse-only retirement modules preserve earned cosmetics, history rows, and keepsakes without rendering active event UI:

- `src/rngween.js`, `src/rngween-limited.js`, `src/rngween-legacy.js`
- `src/black-friday.js`
- `src/rngmas.js` (keeps permanent winter auras, companion skins in `src/winter-companions.js`, `Frostfall (keepsake)` theme via `src/frostfall-keepsake.css`, legacy winter history rows, and internal `events["rngmas-2026"]` participation marker). New rolls do not stamp new `rngmas-2026` entries.

_Documentation updated January 3, 2027._
