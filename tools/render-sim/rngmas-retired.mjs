import React, { act } from "react";
import { createRoot } from "react-dom/client";
import AppearanceMenu from "../../src/components/AppearanceMenu.jsx";
import ActivityFeed from "../../src/components/ActivityFeed.jsx";
import {
  applyProgress,
  emptyProgress,
  parseAndRepairProgress,
  preservePermanentCosmetics,
} from "../../src/progress.js";
import { packVaultSave, unpackVaultSave } from "../../src/save-codec.js";
import { deviceId, trustedDeviceIds } from "../../src/account-security.js";
import { createGameEndpoint } from "../../src/game-api.js";
import { SettingsProvider } from "../../src/use-settings.jsx";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });

export async function run() {
  const legacyRaw = JSON.stringify({
    ...emptyProgress(),
    profile: { id: "winter-vet", username: "frostkeeper", createdAt: 1 },
    balance: 50_000,
    totalEarned: 200_000,
    owned: ["rngmas-star", "pass-snowglobe"],
    rngmas: {
      id: "rngmas-2026",
      claimed: [1, 24],
      finale: true,
      frostfallKeepsake: true,
      snowcoins: 120,
      marketPurchases: ["market-lantern"],
    },
    battlePass: {
      seasonId: "season-2",
      xp: 90_000,
      premium: true,
      claimed: ["free-10", "premium-20", "premium-30"],
    },
    history: [
      {
        id: "adv:1",
        type: "advent-claim",
        at: Date.UTC(2026, 11, 1, 10),
        day: 1,
        ep: 10_000,
      },
      {
        id: "wd:1",
        type: "winter-daily",
        at: Date.UTC(2026, 11, 2, 10),
        missionId: "daily-1",
        name: "First snow",
        ep: 5_000,
        coins: 5,
      },
      {
        id: "wo:1",
        type: "winter-ornament",
        at: Date.UTC(2026, 11, 24, 10),
        milestoneId: "ornaments-24",
        ep: 100_000,
        coins: 20,
      },
      {
        id: "wc:1",
        type: "winter-cabin",
        at: Date.UTC(2026, 11, 25, 10),
        giftId: "ep",
      },
      {
        id: "pr:30",
        type: "pass-reward",
        at: Date.UTC(2026, 11, 28, 10),
        seasonId: "season-2",
        track: "premium",
        level: 30,
        ep: 0,
        productId: "pass-polar-crown",
        name: "Polar Crown",
      },
    ],
  });

  const parsed = parseAndRepairProgress(legacyRaw).progress;
  check(
    parsed.rngmas.participant === true &&
      parsed.rngmas.frostfallKeepsake === undefined &&
      parsed.events["rngmas-2026"]?.at === Date.UTC(2026, 11, 1, 10),
    "legacy RNGmas participation is preserved and Frostfall keepsake theme is stripped",
  );
  check(
    parsed.owned.includes("rngmas-star") &&
      parsed.owned.includes("rngmas-gingerbread") &&
      parsed.owned.includes("rngmas-golden-ticket"),
    "earned RNGmas permanent cosmetics remain owned",
  );
  check(
    parsed.owned.includes("pass-snowglobe") &&
      parsed.owned.includes("pass-polar-crown") &&
      !parsed.owned.includes("pass-zero-mark") &&
      !parsed.owned.includes("pass-silver-thread") &&
      !parsed.owned.includes("pass-horizon-crown"),
    "Season 2 earned auras remain without leaking Season 3 auras",
  );
  check(
    parsed.history.length === 5,
    "all legacy winter history row types survive parsing",
  );

  const preserved = preservePermanentCosmetics(parsed, {
    ...emptyProgress(),
    profile: parsed.profile,
  });
  check(
    preserved.rngmas.participant === true &&
      preserved.events["rngmas-2026"]?.at === Date.UTC(2026, 11, 1, 10),
    "preservePermanentCosmetics retains internal RNGmas participation flag",
  );

  const fresh = {
    ...emptyProgress(),
    profile: { id: "new-player", username: "newcomer", createdAt: 1 },
  };
  const rolled = applyProgress(fresh, {
    type: "complete",
    id: "r1",
    source: "online",
    at: Date.UTC(2026, 11, 15, 12),
    result: { number: 1234, totalEP: 5000, tier: "common", badges: [] },
    cooldownUntil: 0,
  });
  check(
    !rolled.events["rngmas-2026"],
    "new rolls no longer stamp retired rngmas-2026 participation",
  );

  const menuHost = document.createElement("div");
  document.body.append(menuHost);
  const menuRoot = createRoot(menuHost);
  act(() =>
    menuRoot.render(
      <SettingsProvider>
        <AppearanceMenu theme="dark" onTheme={() => {}} passActive={false} />
      </SettingsProvider>,
    ),
  );
  await settle();
  act(() => menuHost.querySelector("button")?.click());
  await settle();
  const menuText = menuHost.textContent ?? "";
  check(
    !/Frostfall/i.test(menuText) && !/Frostfall mode/i.test(menuText),
    "AppearanceMenu omits retired Frostfall keepsake and Frostfall mode",
  );
  act(() =>
    menuRoot.render(
      <SettingsProvider>
        <AppearanceMenu theme="dark" onTheme={() => {}} passActive />
      </SettingsProvider>,
    ),
  );
  await settle();
  const activeMenuText = menuHost.textContent ?? "";
  check(
    /SEASONAL/.test(activeMenuText) && !/TEMPORAL/i.test(activeMenuText),
    "AppearanceMenu uses English SEASONAL heading when pass theme is active",
  );
  act(() => menuRoot.unmount());

  const feedHost = document.createElement("div");
  document.body.append(feedHost);
  const feedRoot = createRoot(feedHost);
  act(() =>
    feedRoot.render(
      <SettingsProvider>
        <ActivityFeed
          progress={parsed}
          onBack={() => {}}
          onAction={() => {}}
          notify={() => {}}
        />
      </SettingsProvider>,
    ),
  );
  await settle();
  const feedText = feedHost.textContent ?? "";
  check(
    /Winter daily/i.test(feedText) &&
      /Winter tree milestone/i.test(feedText) &&
      /Gift cabin opened/i.test(feedText),
    "ActivityFeed renders legacy winter rows cleanly",
  );
  act(() => feedRoot.unmount());

  const polluted =
    '{"__proto__":{"polluted":true},"constructor":{"x":1},"version":1}';
  const packed = packVaultSave(polluted);
  const unpacked = JSON.parse(unpackVaultSave(packed));
  check(
    !Object.prototype.hasOwnProperty.call(unpacked, "__proto__") &&
      !Object.prototype.hasOwnProperty.call(unpacked, "constructor") &&
      !{}.polluted,
    "save-codec strips prototype-pollution keys during vault pack/unpack",
  );

  const map = new Map([["rng-infinite-device-id-v1", "bad id with <script>"]]);
  const storage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
  const safeId = deviceId(storage);
  check(
    /^[A-Za-z0-9._:-]{1,128}$/.test(safeId) &&
      trustedDeviceIds({
        trusted_devices: [safeId, "bad id!", "a".repeat(200)],
      }).length === 1,
    "account-security rejects malformed device IDs and rotates cleanly",
  );

  const fakeServiceAccount = JSON.stringify({
    client_email: "bot@demo.iam.gserviceaccount.com",
    private_key:
      "-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n",
    project_id: "demo",
  });
  const saveJson = JSON.stringify({
    ...emptyProgress(),
    profile: { id: "p-api", username: "apitester", createdAt: 1 },
  });
  const handler = createGameEndpoint({
    verifyToken: async () => ({ sub: "u1", email_verified: true }),
    getAdminAccessToken: async () => "fake-admin-token",
    fetcher: async (url) => {
      const target = String(url);
      if (target.includes("/player_saves/u1"))
        return new Response(
          JSON.stringify({
            fields: { save_data: { stringValue: saveJson } },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      return new Response(JSON.stringify({ error: { status: "NOT_FOUND" } }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    },
  });
  const resp = await handler(
    new Request("https://example.com/api/game/roll", {
      method: "POST",
      headers: {
        Origin: "https://example.com",
        Authorization: "Bearer token-value",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "req-12345678",
        deviceId: "dev-12345678",
        profileId: "p-api",
      }),
    }),
    {
      FIREBASE_PROJECT_ID: "demo",
      FIREBASE_SERVICE_ACCOUNT_JSON: fakeServiceAccount,
      GAME_SESSIONS: {
        idFromName: () => "id-u1",
        get: () => ({
          fetch: async (req) => {
            if (String(req.url).endsWith("/status"))
              return new Response(
                JSON.stringify({
                  ok: true,
                  security: { status: "ok" },
                  verifiedEvents: 0,
                  verifiedAttempts: 0,
                }),
                {
                  status: 200,
                  headers: { "Content-Type": "application/json" },
                },
              );
            return new Response(
              JSON.stringify({
                ok: false,
                code: "roll-not-ready",
                retryAfterMs: 4200,
              }),
              {
                status: 429,
                headers: {
                  "Content-Type": "application/json",
                  "Retry-After": "5",
                },
              },
            );
          },
        }),
      },
    },
  );
  check(
    resp.status === 429 && resp.headers.get("Retry-After") === "5",
    `game-api forwards Retry-After header on 429 responses (got ${resp.status}, ${resp.headers.get("Retry-After")})`,
  );

  return results;
}
