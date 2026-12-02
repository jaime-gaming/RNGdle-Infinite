# Investigation: Cloud-roll outage banner

## Meaning and limitations

The banner appears after a roll request fails with a network error (HTTP 0) or
HTTP 500–599 and the device saves a replacement roll. Its reference gives a
coarse stage for classified Worker failures; the Worker log tag identifies the
specific dependency. Restrictions, 401/403/409/429 decisions, invalid responses
and account changes must not activate the fallback.

The production path is Firebase session and ID token → `/api/game/roll` Worker →
Firebase public signing keys → account Durable Object and restriction record read
with the service account → `player_saves` read with the player's token → roll
plan → Durable Object. Cloud synchronization separately uses the Firebase
client and Firestore rules. A 503 may come from any of these dependencies;
`CL316`, `CL317` and `CL318` identify deployment setup, player-save read and
other Worker dependencies, respectively. `NT605` means the response lacked a
more specific stage. HTTP 0 may mean a network block, timeout or failure before
reaching the Worker.

## Defects corrected locally

- Recovery previously checked session and restrictions but not the player's save.
  It could announce recovery while the next roll still failed its Firestore read.
  Recovery now checks that read and requires `saveChecked: true`. A Worker too old
  to acknowledge this check cannot be mistaken for a recovered service. A missing
  save is allowed so normal reconciliation can create it.
- Restriction-read and Durable Object failures shared the same session log tag;
  they now have distinct tags. Firestore network-error logs redact the UID.
- The deployment check treated an anonymous `401 sign-in-required` as proof of
  end-to-end operation. It only proves the route responds and bindings exist; it
  cannot validate the secret, permissions or connections. The check now says so.
- The banner promised indefinite automatic retries, but the existing limit is 40.
  The limit remains to avoid indefinite traffic, and the text now says to reload
  after a long outage. A successful read does not guarantee the next write or roll;
  reconciliation retains its own rules.
- Cloud roll failures now retain the Worker’s coarse `hint` as a support
  reference (`CL316` setup, `CL317` player-save read, `CL318` dependency), while
  keeping detailed `cloud-game-*` tags and messages in server logs only. The
  automatic-local-play warning shows that reference; Cloud save load and sync
  errors show their `CL301`/`CL302` references in Cloud Account.

Vite development uses a simulated authority and does not verify Firebase or
Firestore, so its rolls cannot establish production health.

## Production diagnosis

The earlier Worker log `cloud-game-service-account-missing` confirmed that
`FIREBASE_SERVICE_ACCOUNT_JSON` was absent at that time. The operator has since
added the secret, so the current cause is not yet established. Confirm the
correct Worker, environment, and deployed version, then obtain fresh sanitized
logs before assuming that the secret is still absent. If still needed, create a dedicated
Google service account with suitable Firestore access, and install its complete
JSON as a Cloudflare Worker secret using `npx wrangler secret put
FIREBASE_SERVICE_ACCOUNT_JSON`. Do not paste it into chat, source code, a Vite
environment variable or a browser bundle. Then verify an authenticated Cloud
status and roll; further failures may reveal additional permissions or service
issues. The change to the secret and any production deployment require authorized
operator access and are not performed by local tests.

## Validate a local key without exposing it

From a trusted operator shell, run `npm run check:service-account < /private/path/key.json`. The check prints only a generic result. It validates JSON, the optional project ID, and the RSA private-key format; it does not read the deployed Worker secret or prove Google/IAM access. Never paste the key into chat or source control. A rotated key now invalidates the cached access token, even when the service-account email is unchanged.

## Manual production verification

The repository tests cannot establish live Firebase, Firestore, Cloudflare or DNS
health. No production deploy or rules update was performed. The current cause
remains unknown until the live account is tested.

1. In **Cloudflare → Workers & Pages → rngdle-infinite → Settings → Variables
   and Secrets**, confirm `FIREBASE_PROJECT_ID` is `rngdle-infinite-jg` and the
   `FIREBASE_SERVICE_ACCOUNT_JSON` secret exists in the production environment.
   Do not paste or share its value. Confirm the `GAME_SESSIONS` binding and `v1`
   SQLite migration are deployed from `wrangler.jsonc`. A secret-name listing
   does not prove that its JSON or IAM permissions are valid.
2. In **Firebase Console → Authentication**, confirm Email/Password and Google
   are enabled and `rngdle-infinite.jaime-gaming.com` is an authorized domain.
   `npm run check:firebase` can check the public Auth provider/domain settings
   from a machine that can reach Firebase; it does not test Firestore or Worker
   permissions.
3. Confirm Firestore rules match this repository's `firestore.rules` in
   project `rngdle-infinite-jg`. If the live rules are stale, review and then
   run `npm run deploy:rules` from an authenticated operator shell; this updates
   production rules and is not done by the app. The save document must remain
   readable to its owner, and the private `cloud_security_status` document must
   remain client-inaccessible.
4. Confirm the intended Worker release is deployed to
   `rngdle-infinite.jaime-gaming.com`. `npm run deploy:worker` deploys the
   Worker and its Durable Object migration; it is a production action, so run
   it only through the approved release process. The anonymous deployment check
   only proves the route responds, not that a signed-in save or roll works.
5. Sign in with a test Cloud Account, open **Settings → Cloud Account**, and
   confirm the save status changes to **Progress backed up**. Make a harmless
   progress change, wait for sync, and verify in DevTools Network that the
   authenticated `/api/game/roll` succeeds and the save write succeeds. Confirm
   the corresponding `player_saves` document updates in Firestore without
   copying its contents or UID into chat. Then sign in on a second browser and
   confirm the same Cloud profile loads without replacing local progress.
6. If a roll fails, record only the HTTP status, `Reference` code and broad
   `hint`; never share Authorization headers, Firebase tokens, account IDs or
   save bodies. Check **Workers → rngdle-infinite → Logs** or run
   `npx wrangler tail`. `CL316` points to Worker setup, `CL317` to the player
   save read, and `CL318` to another Worker dependency. Follow the matching
   `cloud-game-*` log tag in `cloud-game-security.md`; `CL301`/`CL302` in Cloud
   Account point to save load/sync instead. HTTP 0 is a client/network failure;
   401 is sign-in; 403/409/429 are decisions, not generic outages.

An unauthenticated 401, local Vite authority simulation or passing repository
tests is not sufficient proof of production Cloud health. No production data or
rules were changed by this investigation.
