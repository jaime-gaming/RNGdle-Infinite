import { expect, test } from "@playwright/test";
import {
  requestGameStatus,
  setGameTokenSource,
} from "../src/game-authority-client.js";

test("a recovery check requires save-read confirmation but accepts restrictions", async () => {
  const originalFetch = globalThis.fetch;
  setGameTokenSource(async () => ({
    uid: "account",
    getIdToken: async () => "token",
  }));
  try {
    for (const [status, body, expected] of [
      [200, { ok: true, security: { status: "clear" } }, null],
      [
        503,
        { ok: false, security: { status: "clear" }, saveChecked: true },
        null,
      ],
      [
        200,
        { ok: true, security: { status: "clear" }, saveChecked: true },
        "clear",
      ],
      [
        403,
        {
          ok: false,
          code: "cloud-restricted",
          security: { status: "restricted" },
        },
        "restricted",
      ],
    ]) {
      globalThis.fetch = async (url) => {
        expect(url).toBe("/api/game/status?checkSave=1");
        return Response.json(body, { status });
      };
      const security = await requestGameStatus("account", null, {
        checkSave: true,
      });
      expect(security?.status ?? null).toBe(expected);
    }
  } finally {
    globalThis.fetch = originalFetch;
    setGameTokenSource(null);
  }
});
