import { expect, test } from "@playwright/test";
import {
  describeCloudVerificationFailure,
  requestServerRoll,
  setGameTokenSource,
} from "../src/game-authority-client.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

test("Cloud Worker hints give safe, stage-specific references", async () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const originalSessionStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage",
  );
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: memoryStorage(),
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: memoryStorage(),
  });
  setGameTokenSource(async (userId) => ({
    uid: userId,
    getIdToken: async () => "test-id-token",
  }));

  try {
    for (const { code, hint, reference } of [
      {
        code: "game-security-unavailable",
        hint: "deployment",
        reference: "CL316",
      },
      {
        code: "game-security-unavailable",
        hint: "dependency",
        reference: "CL318",
      },
      {
        code: "cloud-save-unavailable",
        hint: "save",
        reference: "CL317",
      },
      {
        code: "game-security-unavailable",
        hint: "unknown",
        reference: "NT605",
      },
    ]) {
      globalThis.fetch = async () =>
        Response.json(
          {
            ok: false,
            code,
            hint,
            message:
              "Cloud rolls cannot be verified right now. Your saved progress is safe; try again later or continue locally.",
          },
          { status: 503 },
        );
      let failure;
      try {
        await requestServerRoll("test-user", "test-profile");
      } catch (error) {
        failure = error;
      }

      expect(failure).toMatchObject({
        code,
        hint,
        reference,
        status: 503,
      });
      expect(failure.message).not.toContain("cloud-game-");
      expect(describeCloudVerificationFailure(failure)).toMatchObject({
        reference,
        hint,
        status: 503,
        where: "the Worker could not verify the roll",
      });
    }
  } finally {
    setGameTokenSource(null);
    globalThis.fetch = originalFetch;
    if (originalLocalStorage)
      Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
    else delete globalThis.localStorage;
    if (originalSessionStorage)
      Object.defineProperty(
        globalThis,
        "sessionStorage",
        originalSessionStorage,
      );
    else delete globalThis.sessionStorage;
  }
});
