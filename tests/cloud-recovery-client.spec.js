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

    const observed = [];
    for (const [body, expectedRef] of [
      [
        {
          ok: false,
          code: "game-security-unavailable",
          setupIssue: "service-account-missing",
        },
        "CL316",
      ],
      [
        {
          ok: false,
          code: "cloud-save-unavailable",
          hint: "save",
        },
        "CL317",
      ],
      [
        {
          ok: false,
          code: "game-security-unavailable",
          hint: "dependency",
        },
        "CL318",
      ],
    ]) {
      globalThis.fetch = async () => Response.json(body, { status: 503 });
      await requestGameStatus("account", null, {
        checkSave: true,
        onFailure: ({ reference }) => observed.push(reference),
      });
      expect(observed.at(-1)).toBe(expectedRef);
    }
  } finally {
    globalThis.fetch = originalFetch;
    setGameTokenSource(null);
  }
});
