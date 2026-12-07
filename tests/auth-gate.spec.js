import { expect, test } from "./helpers/clock.js";
import { waitForApp } from "./helpers/app.js";
import { cloudGameAccess } from "../src/auth-gate.js";

test("cloud play requires a configured, ready account unless local play was chosen", () => {
  expect(
    cloudGameAccess({
      required: true,
      configured: false,
      authReady: true,
    }).allowed,
  ).toBe(false);
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: true,
      userId: null,
    }),
  ).toMatchObject({
    allowed: false,
    message: expect.stringContaining("needs an account"),
    reason: "account-required",
  });
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: true,
      userId: "uid-1",
      passwordRequired: true,
    }).message,
  ).toContain("password");
  expect(
    cloudGameAccess({
      required: true,
      configured: false,
      authReady: false,
      localPlay: true,
    }),
  ).toEqual({ allowed: true, message: "" });
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: false,
      userId: null,
      localPlay: true,
      localProfileRequired: true,
    }),
  ).toMatchObject({
    allowed: false,
    message: expect.stringContaining("profile name"),
  });
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: false,
      userId: null,
      localPlay: true,
      localProfileRequired: false,
    }).allowed,
  ).toBe(true);
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: true,
      userId: "google-only",
      passwordRequired: true,
      localPlay: true,
    }).allowed,
  ).toBe(false);
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: true,
      userId: "uid-1",
    }).allowed,
  ).toBe(true);
});

test("maintenance pauses online features without blocking gameplay", () => {
  expect(
    cloudGameAccess({
      required: true,
      configured: true,
      authReady: true,
      userId: "uid-1",
      maintenance: true,
    }),
  ).toEqual({
    allowed: true,
    message:
      "Online features are paused during maintenance; progress on this device keeps working.",
  });
});

test("deployments that allow local play do not need an extra opt-in", () => {
  expect(
    cloudGameAccess({
      required: false,
      configured: false,
      authReady: false,
    }),
  ).toEqual({ allowed: true, message: "" });
});

test("a blocked page names the missing account and offers the fix", async () => {
  const { playGateCopy } = await import("../src/auth-gate.js");
  const blocked = playGateCopy(
    cloudGameAccess({ required: true, configured: true, authReady: true }),
  );
  expect(blocked).toMatchObject({
    title: "Your next roll needs an account",
    reason: "account-required",
  });
  // The gate now guards the roll only, so its copy must say what is still open.
  expect(blocked.detail).toMatch(/look around/i);
  expect(blocked.detail).toMatch(/shop|pass|tasks|badges/i);
  expect(blocked.message).toMatch(/needs an account/i);
  // Allowed play has no gate at all.
  expect(playGateCopy({ allowed: true, message: "" })).toBeNull();
  // Every refusal is understandable even without a specific reason.
  const fallback = playGateCopy({
    allowed: false,
    reason: "something-new",
    message: "Paused for now.",
  });
  expect(fallback.title).toBe("Play is paused");
  expect(fallback.detail).toBe("Paused for now.");
});
