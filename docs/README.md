# RNGdle Infinite Documentation

Technical and player-system references live here. For the player overview, see [`README.md`](../README.md).

## Guides

- **[Architecture](architecture.md)** — Frontend shell, routing, Web Worker scoring & chest draws, Cloudflare Worker/Durable Object API, and static headers.
- **[Gameplay & Economy](gameplay-and-economy.md)** — Core roll loop, exact rarity distribution, Chests (`v0.7`, `/shop/chests/odds`), Battle Pass Season 3 (_Chests, Chests, Chests!_), progression resets, and retired event compatibility.
- **[Cloud Sync & Security](cloud-and-security.md)** — Firebase Auth, Firestore write rate-limiting (`CL302`), Durable Object cooldown authority, offline fallback rules, vault codec (`rngvault4:`), and device ID validation.
- **[Releasing & Verification](releasing.md)** — Version label scheme, verification commands, merge conventions, and Firestore rules deployment.

## Root policies

- [Contributing guide](../CONTRIBUTING.md)
- [Security policy](../SECURITY.md)
- [Release history](../CHANGELOG.md)
- [Third-party notices](../THIRD_PARTY_NOTICES.md)
- [License (CC BY-NC 4.0)](../LICENSE)

_Documentation updated January 3, 2027._
