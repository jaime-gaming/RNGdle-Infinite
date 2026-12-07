# RNGdle Infinite

Roll a random number from `0` to `1,000,000`. Discover over 150 badges, open six-slot rarity chests, collect companions, level your Battle Pass, and climb through upgrades and rebirths — with no ads and no real-money purchases.

**[Play RNGdle Infinite](https://rngdle-infinite.jaime-gaming.com/)**

[How to play](#how-to-play) · [What you can discover](#what-you-can-discover) · [Chests](#chests) · [Battle Pass](#battle-pass) · [Keep your progress](#keep-your-progress) · [FAQ](#faq) · [Privacy & contact](#privacy--contact) · [Docs](docs/README.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [Credits](#credits)

![Rolling a number in RNGdle Infinite](media/roll.png)

## How to play

1. Press **Roll** to draw a random number between `0` and `1,000,000`.
2. Every number earns **EP** based on its rarity tier — from **Trash** up to **GODLY** — plus matching property badges.
3. Spend EP in the **Shop** on faster roll cadence, charged **Skills**, **Auras**, **Chests**, **Offline Roller**, and automation tools.
4. Complete daily, weekly, and season **Tasks** for bonus EP and Battle Pass experience (**BPEP**).
5. Push past milestones with **Rebirth**, **Prestige**, **Rollback**, and **Fresh Start**.

![A scored roll result with badges](media/result.png)

## What you can discover

- **150+ property badges** spanning primes, palindromes, Kaprekar numbers, narcissistics, perfect numbers, factorions, emirps, patterns, and rare coincidences.
- **16 illustrated companions** with distinct portraits and signature effects.
- **Permanent auras** across permanent shop families plus limited collections in **Special & Limiteds**.
- **25 pinned bookmarks** to keep favorite rolls from trimming out of your `20,000`-entry activity history.

![The EP shop and shelves](media/shop.png)

## Chests

Open **Shop → Chests** (`/shop/chests`) to buy five compact rarity vaults with EP: **Common**, **Rare**, **Epic**, **Mythic**, and **GODLY**.

- Purchasing a chest opens a dedicated full-screen vault styled to match your active theme and the chest's rarity.
- Click each of the **6 rectangular slots** individually to roll a real number at or above the chest's rarity tier.
- Chests display **numbers and rarity only** — badges, skills, and companions never apply or unlock from chests, and your main roll stats and cooldowns remain unchanged.
- Each slot grants a balanced random reward scaled to its rolled tier: EP, Battle Pass BPEP (or EP off-season), banked boosts, unowned companions, or five permanent vault auras. Pending chests save after every slot so reloading never rerolls or loses progress.

## Battle Pass

**Season 3 · Chests, Chests, Chests!** runs from **January 3, 2027 to January 30, 2027 at 00:00 UTC**.

- **30 levels** (`1,500 BPEP` each) earned from online rolls and pass missions (daily, weekly, and season).
- Optional **EP-only premium track** (`2,000,000 EP`, zero real money).
- Permanent Season 3 auras: **Zero Mark** (Free 10), **Silver Thread** (Premium 20), and **Horizon Crown** (Premium 30).
- Past level 30, every `500 BPEP` banks into `50,000 EP` overflow.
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

**What happened to RNGmas 2026 and older events?** RNGmas 2026, New Year's Eve 2026, Black Friday, and RNGween are retired. Every aura, companion skin, Frostfall keepsake theme (if earned), activity log row, and participation marker remains preserved in your save.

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
