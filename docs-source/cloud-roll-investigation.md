# Investigation: Cloud-roll outage banner

## Meaning and limitations

The banner appears after a roll request fails with a network error (HTTP 0) or
HTTP 500–599 and the device saves a replacement roll. It does not by itself
identify the failed dependency. Restrictions, 401/403/409/429 decisions, invalid
responses and account changes must not activate the fallback.

The production path is Firebase session and ID token → `/api/game/roll` Worker →
Firebase public signing keys → account Durable Object and restriction record read
with the service account → `player_saves` read with the player's token → roll
plan → Durable Object. Cloud synchronization separately uses the Firebase
client and Firestore rules. A 503 may come from any of these dependencies;
HTTP 0 may mean a network block, timeout or failure before reaching the Worker.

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

If the problem persists:

1. Reproduce it and record the status and `code`/`hint` of `/api/game/roll` or
   `/api/game/status` from the browser Network panel. Never share Authorization
   headers, tokens, save content or account identifiers. HTTP 0 is a local/network
   failure or timeout; 503 is a service answer; 401 is authentication; 403/409/429
   have different meanings and are not generic outages.
2. Check **Workers → rngdle-infinite → Logs** or `npx wrangler tail`. The
   `cloud-game-*` tags in `cloud-game-security.md` identify the dependencies. An
   older Worker may log restriction-read failures under the session tag: inspect
   the detail as well.
3. Verify the project, secret validity, IAM permissions and `GAME_SESSIONS`
   binding/migration. A `player_saves` 403 requires checking the player's token,
   rules and project, not only service-account permissions.
4. With the correct Worker and rules deployed, test authenticated save read and
   write, status with the recovery save check, a real roll, and fallback followed
   by reconciliation. An anonymous 401 or a Vite test is not sufficient.

Local simulations cannot establish production DNS, Cloudflare configuration,
Firebase permissions or incident.io routing. No production data or rules were
changed by this investigation.
