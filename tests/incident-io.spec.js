import { expect, test } from "@playwright/test";
import worker from "../src/edge-worker.js";

test("the retired client error route is not exposed by the Worker", async () => {
  const response = await worker.fetch(
    new Request("https://game.example/api/client-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "UI101", source: "render-boundary" }),
    }),
    {},
  );

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ ok: false, code: "not-found" });
});
