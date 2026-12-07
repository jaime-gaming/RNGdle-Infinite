import { expect, test } from "@playwright/test";
import {
  checkDeploymentHealth,
  workerDomain,
} from "../tools/worker-health.mjs";

function respond(status, body) {
  return async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
}

test("a route check reads the custom domain from the Worker config", () => {
  expect(workerDomain()).toBe("https://rngdle-infinite.jaime-gaming.com");
});

test("a sign-in-required response confirms the route only", async () => {
  const health = await checkDeploymentHealth(
    "https://game.example",
    respond(401, { ok: false, code: "sign-in-required" }),
  );
  expect(health.healthy).toBe(true);
  expect(health.message).toContain("401 sign-in-required");
  expect(health.message).toContain(
    "does not verify Cloud credentials or rolls",
  );
  expect(health.setup).toContain("authenticated Cloud roll and sync");
});

test("an unexpected response is not treated as a healthy route", async () => {
  const health = await checkDeploymentHealth(
    "https://game.example",
    respond(503, { ok: false, code: "game-security-unavailable" }),
  );
  expect(health.healthy).toBe(false);
  expect(health.message).toContain("503");
  expect(health.setup).toContain("Worker route");
});

test("an unreachable or unexpected answer is a failed route check", async () => {
  const offline = await checkDeploymentHealth(
    "https://game.example",
    async () => {
      throw new Error("getaddrinfo ENOTFOUND");
    },
  );
  expect(offline.healthy).toBe(false);
  expect(offline.setup).toContain("DNS");

  const wrong = await checkDeploymentHealth(
    "https://game.example",
    respond(200, { ok: true }),
  );
  expect(wrong.healthy).toBe(false);
  expect(wrong.message).toContain("200");
});
