# Google sign-in: custom Firebase Hosting domain

The production client uses `auth.jaime-gaming.com` as its Firebase Auth
`authDomain`. This is a hostname, not a URL: do not include a scheme, slash or
path in `VITE_FIREBASE_AUTH_DOMAIN`. The game itself remains at
`https://rngdle-infinite.jaime-gaming.com` on Cloudflare Workers. The auth host
is a separate Firebase Hosting custom domain for the **same** Firebase project,
`rngdle-infinite-jg`.

## Before deploying the changed client

1. In Firebase Hosting, confirm `auth.jaime-gaming.com` is connected and its
   HTTPS certificate is active. DNS pointing at Firebase alone does not prove
   the HTTPS endpoint is ready. Check that
   `https://auth.jaime-gaming.com/__/auth/handler` reaches the Firebase auth
   handler, not the game SPA. A direct visit without sign-in state can show a
   Firebase missing-state message; an HTTPS or hosting error is not success.
2. In Firebase Authentication → Settings → Authorized domains, retain the
   existing domains and add `auth.jaime-gaming.com` and
   `rngdle-infinite.jaime-gaming.com` if absent. Keep `localhost` and the legacy
   domains if they are still needed.
3. In Google Cloud Console, select project `rngdle-infinite-jg` → APIs &
   Services → Credentials → the web OAuth client used by Firebase's Google
   provider. Under **Authorized JavaScript origins**, retain existing entries
   and add `https://rngdle-infinite.jaime-gaming.com` and
   `https://auth.jaime-gaming.com`. Under **Authorized redirect URIs**, retain
   existing entries and add exactly
   `https://auth.jaime-gaming.com/__/auth/handler`. The bare domain alone is
   not the callback. Save and allow time for the change to propagate.
4. Deploy the Worker and its matching production client only after these checks.
   This configuration change is bundled at build time; a Worker runtime secret
   cannot replace the Vite setting. No provider settings are changed by a local
   build or a GitHub merge.

The Google account chooser may display the custom domain; its precise wording
and branding are controlled by Google and the OAuth consent screen. A custom
hostname does not guarantee that the text displays the game name.

## Verify and rollback

With a disposable test account on the real game origin, verify Google popup
sign-in, returning to the app, existing-account linking, sign-out and a Cloud
save. Confirm the expected account is used and no progress is lost. Also test
popup-blocked redirect and linking in the browsers the game supports, including
browsers with third-party storage restrictions. The separate auth host remains
cross-origin with the game; Firebase warns that redirect fallback can fail
under storage partitioning. A successful popup alone does not validate that
fallback. If it fails, investigate Firebase's documented same-origin proxy or
other supported options rather than weakening browser settings or security.

A local test, DNS lookup or anonymous Worker status cannot establish that OAuth,
Firebase Hosting HTTPS or authenticated Cloud synchronization works in
production. If the new flow fails, restore
`VITE_FIREBASE_AUTH_DOMAIN=rngdle-infinite-jg.firebaseapp.com` in the production
build and deploy that rollback; keep the existing OAuth redirect URI for it.
Do not share OAuth authorization URLs, tokens, session data or private saves
when reporting a problem. Error codes and sanitized provider logs are enough.

Reference: https://firebase.google.com/docs/auth/web/google-signin#customizing-the-redirect-domain-for-google-sign-in
and https://firebase.google.com/docs/auth/web/redirect-best-practices.
