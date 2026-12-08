# RNGdle Infinite

Roll a random number from `0` to `1,000,000`. Discover over 240 badges, open single-number six-digit rarity chests, collect companions, level your Battle Pass, and climb through upgrades and rebirths — with no ads and no real-money purchases.

**[Play RNGdle Infinite](https://rngdle-infinite.jaime-gaming.com/)**

[How to play](#how-to-play) · [What you can discover](#what-you-can-discover) · [Chests](#chests) · [Battle Pass](#battle-pass) · [Keep your progress](#keep-your-progress) · [FAQ](#faq) · [Privacy & contact](#privacy--contact) · [Docs](docs/README.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [Credits](#credits)

![Rolling a number in RNGdle Infinite](media/roll.png)

## How to play

1. Press **Roll** to draw a random number between `0` and `1,000,000`.
2. Every number earns **EP** based on its rarity tier — from **Trash** up to **Godly** — plus matching property badges.
3. Spend EP in the **Shop** on faster roll cadence, charged **Skills**, **Auras**, **Chests**, **Offline Roller**, and automation tools.
4. Complete daily, weekly, and season **Tasks** for bonus EP and Battle Pass experience (**BPEP**).
5. Push past milestones with **Rebirth**, **Prestige**, **Rollback**, and **Fresh Start**.

![A scored roll result with badges](media/result.png)

## What you can discover

- **240+ property badges** spanning primes, palindromes, Kaprekar numbers, narcissistics, perfect numbers, factorions, emirps, patterns, and rare coincidences.
- **16 illustrated companions** with distinct portraits and signature effects.
- **Permanent auras** across permanent shop families plus limited collections in **Special & Limiteds**.
- **25 pinned bookmarks** to keep favorite rolls from trimming out of your `20,000`-entry activity history.
- **Verified event markers & sharing:** showcase verified historical event tags (`@event:[...]`) in your profile bio or beside your username, with Cloud Account Discord roll sharing (plus an optional Discord username badge).

![The EP shop and shelves](media/shop.png)

## Chests

Open **Shop → Chests** (`/shop/chests`) to buy five compact rarity vaults with EP: **Common** (`175k`), **Rare** (`500k`), **Epic** (`1.1M`), **Mythic** (`3.0M`), and **Godly** (`6.5M`). Full odds, reward tables, and aura previews are published at `/shop/chests/odds`.

- Opening a chest enters a dedicated full-screen `100dvh` vault styled to match your active theme and the chest's rarity.
- Click each of the **6 vertical digit reels** (`0–9` per reel, or `10` on reel 1 for `1,000,000`) to lock in **one real number** at or above the chest's minimum rarity tier, then click **Unlock chest** to unseal your reward.
- Chests display **numbers and rarity only** — badges, skills, and companions never apply or unlock from chests, and your main roll stats and cooldowns remain unchanged.
- Each chest grants **one balanced reward** scaled to the rolled tier: EP, Vault Cache EP, Battle Pass BPEP (or EP off-season), banked boosts, Task Skip tokens, bonus banked chests, tier-matched companions, regular Shop auras, or exclusive vault auras.
- Normal **online rolls** can drop rare free banked Shop chests (`0.45%`) and active-season Battle Pass chests (`+0.20%`; `0.65%` combined). Offline rolls never drop chests. Pending chests save after every digit so reloading never rerolls or loses progress.

## Battle Pass

**Season 3 · Chests, Chests, Chests!** runs from **January 3, 2027 to January 30, 2027 at 00:00 UTC**.

- **30 levels** (`500 BPEP` each, `15,000 BPEP` total) earned from online rolls and pass missions (daily, weekly, and season).
- Optional **EP-only premium track** (`2,000,000 EP`, zero real money) and an opt-in site-wide golden-orange (`#ff9f1c`) seasonal theme.
- Permanent Season 3 auras: **Vault Latch** (Free 10) and **Gilded Seam** (Premium 20), also droppable from Season 3 pass chests.
- **10 Season 3 Chest stops** across the track plus **1 Upgradable Season 3 Chest** every `500` overflow BPEP past level 30. Every track and post-level-30 overflow chest enters a 4-click rarity forge that can upgrade the **chest rarity** (`Common → Rare → Epic`) without ever altering the rolled number.
- Earned auras, companion skins, keepsakes, and archive rows from retired seasons (**First Light**, **RNGmas 2026**) stay permanently on your save.

![Rebirth ladder and progression milestones](media/rebirth.png)

## Keep your progress

- **Online accounts** sign in with email/password via Firebase Auth, verify roll cooldowns against the edge service, and sync automatically across devices.
- **Local profiles** work fully offline in your browser. You can export and import compact compressed save strings (`rngvault4:`) anytime.
- **Safety backups:** When a reconciliation, import, or conflict switches saves, the replaced copy is kept inside **Settings → Restore save** so you can always recover it.

![Save recovery backups in Settings](media/save-recovery.png)

## FAQ

**Does anything change normal roll odds?** No. Every integer from `0` to `1,000,000` has the exact same chance on normal rolls; companions and upgrades never alter luck. Chests explicitly roll uniformly within `tier >= chest rarity` using the same scoring table.

**Can I choose a number?** No. Each roll is random; repeats are part of the game.

**Can I play offline?** Yes. A named local profile keeps progress on your device, and cloud accounts sync once reconnected. Offline Roller earns while the game is closed and displays a full-screen return summary.

**What happened to RNGmas 2026 and older events?** RNGmas 2026, New Year's Eve 2026, Black Friday, and RNGween are retired. Every permanent aura (including Frostbound), companion skin, activity log row, and participation marker remains preserved in your save.

**Is this the original RNGdle?** No. This is an independent game inspired by the original.

## Privacy & contact

Read [Privacy & Rights](https://rngdle-infinite.jaime-gaming.com/privacy) and the [Terms of Service](https://rngdle-infinite.jaime-gaming.com/tos). Questions? Email [jaimegamingpro@gmail.com](mailto:jaimegamingpro@gmail.com).

## License and project policies

RNGdle Infinite's original code and other original project material are licensed under [Creative Commons Attribution-NonCommercial 4.0 International](LICENSE) (CC BY-NC 4.0). Attribution is required and licensed reuse is limited to noncommercial purposes. Third-party artwork, fonts, and packages retain their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

- [Documentation index](docs/README.md)
- [Contribution guide](CONTRIBUTING.md)
- [Private security reporting](SECURITY.md)
- [Release history and development notes](CHANGELOG.md)

## Credits

- The original [RNGdle](https://www.rngdle.com/) by Cam / sparrowpatch.
- Badge references from [RNGdle Tools](https://rng.cubityfir.st/).
- Badge artwork by [Twemoji](https://github.com/jdecked/twemoji), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Fonts: Inter, Plus Jakarta Sans, and Space Mono. Icons: [Lucide](https://lucide.dev/).

_Documentation updated January 3, 2027._
