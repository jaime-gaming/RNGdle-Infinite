import { expect, test } from "./helpers/clock.js";
import { emptyProgress } from "../src/progress.js";
import { packVaultSave } from "../src/save-codec.js";
import { createGameEndpoint } from "../src/game-api.js";
import { retryAfterHeaderMs } from "../src/game-authority-client.js";

const responseWith = (value) => ({
  headers: { get: (key) => (key === "Retry-After" ? value : null) },
});

test("Retry-After in seconds is read as milliseconds", () => {
  expect(retryAfterHeaderMs(responseWith("30"))).toBe(30_000);
  expect(retryAfterHeaderMs(responseWith(" 5 "))).toBe(5_000);
  expect(retryAfterHeaderMs(responseWith("0"))).toBe(0);
});

test("Retry-After as an HTTP date becomes the remaining wait", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const at = new Date(now + 90_000).toUTCString();
  expect(retryAfterHeaderMs(responseWith(at), now)).toBe(90_000);
});

test("an unusable Retry-After is ignored instead of guessed", () => {
  expect(retryAfterHeaderMs(responseWith(null))).toBe(null);
  expect(retryAfterHeaderMs(responseWith(""))).toBe(null);
  expect(retryAfterHeaderMs(responseWith("soon"))).toBe(null);
  expect(retryAfterHeaderMs(responseWith("-5"))).toBe(null);
  expect(retryAfterHeaderMs(responseWith("1.5"))).toBe(null);
  expect(retryAfterHeaderMs(undefined)).toBe(null);
  expect(retryAfterHeaderMs({})).toBe(null);
});

test("the Worker propagates Retry-After on 429 roll refusals", async () => {
  const progress = {
    ...emptyProgress(),
    profile: { id: "profile-retry", username: "retryplayer", createdAt: 1 },
    owned: [],
    skills: [],
    equippedSkills: [],
    skillCharge: {},
  };
  const packed = packVaultSave(JSON.stringify(progress));
  for (const [upstreamHeader, expected] of [
    ["45", "45"],
    [null, "30"],
  ]) {
    const endpoint = createGameEndpoint({
      verifyToken: async () => ({ sub: "user-retry" }),
      getAdminAccessToken: async () => "admin-access-token",
      fetcher: async (input) => {
        const url = new URL(input);
        if (url.pathname.endsWith("player_saves/user-retry"))
          return Response.json({
            fields: { save_data: { stringValue: packed } },
          });
        if (url.pathname.includes("cloud_restrictions"))
          return new Response("", { status: 404 });
        return new Response("", { status: 404 });
      },
    });
    const env = {
      FIREBASE_PROJECT_ID: "rngdle-test-project",
      FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({
        type: "service_account",
        client_email: "game-worker@rngdle-test-project.iam.gserviceaccount.com",
        private_key: "unused by the injected test token provider",
      }),
      GAME_SESSIONS: {
        idFromName: (name) => name,
        get: () => ({
          fetch: (request) => {
            const path = new URL(request.url).pathname;
            if (path === "/status")
              return Response.json({ security: { status: "clear" } });
            const headers = upstreamHeader
              ? { "Retry-After": upstreamHeader }
              : {};
            return new Response(
              JSON.stringify({
                ok: false,
                code: "roll-cooldown",
                security: { status: "clear" },
                retryAfterMs: 30_000,
              }),
              { status: 429, headers },
            );
          },
        }),
      },
    };
    const response = await endpoint(
      new Request("https://game.example/api/game/roll", {
        method: "POST",
        headers: {
          Origin: "https://game.example",
          "Content-Type": "application/json",
          Authorization: "Bearer firebase-id-token",
        },
        body: JSON.stringify({
          requestId: "request-retry-0001",
          deviceId: "device-retry-0001",
          profileId: "profile-retry",
        }),
      }),
      env,
    );
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe(expected);
  }
});
