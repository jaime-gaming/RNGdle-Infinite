import { expect, test } from "./helpers/clock.js";
import {
  linkOutcomeFromRedirect,
  readLinkNotice,
  writeLinkNotice,
} from "../src/use-firebase-auth.js";

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

test("a Google link redirect is reported as a link, not a plain sign-in", () => {
  const linked = linkOutcomeFromRedirect({
    operationType: "link",
    providerId: "google.com",
  });
  expect(linked).toEqual({
    ok: true,
    linked: true,
    providerId: "google.com",
  });
  expect(linkOutcomeFromRedirect({ operationType: "signIn" })).toBe(null);
  expect(
    linkOutcomeFromRedirect({
      operationType: "link",
      user: { providerData: [{ providerId: "google.com" }] },
    })?.providerId,
  ).toBe("google.com");
  expect(linkOutcomeFromRedirect(null)).toBe(null);
});

test("a pending link notice is read once, per account", () => {
  const previous = globalThis.sessionStorage;
  globalThis.sessionStorage = fakeStorage();
  try {
    writeLinkNotice({ id: "account-1" }, "google");
    expect(readLinkNotice({ id: "account-1" })).toBe("google");
    // Reading consumes it, so a notice cannot repeat on every render.
    expect(readLinkNotice({ id: "account-1" })).toBe(null);
    // Another account never sees someone else's notice.
    writeLinkNotice({ id: "account-2" }, "google");
    expect(readLinkNotice({ id: "account-1" })).toBe(null);
    expect(readLinkNotice({ id: "account-2" })).toBe("google");
  } finally {
    if (previous === undefined) delete globalThis.sessionStorage;
    else globalThis.sessionStorage = previous;
  }
});

test("a closed session storage never breaks the link flow", () => {
  const previous = globalThis.sessionStorage;
  globalThis.sessionStorage = {
    getItem() {
      throw new Error("storage closed");
    },
    setItem() {
      throw new Error("storage closed");
    },
    removeItem() {
      throw new Error("storage closed");
    },
  };
  try {
    expect(() => writeLinkNotice({ id: "account-1" }, "google")).not.toThrow();
    expect(readLinkNotice({ id: "account-1" })).toBe(null);
  } finally {
    if (previous === undefined) delete globalThis.sessionStorage;
    else globalThis.sessionStorage = previous;
  }
});
