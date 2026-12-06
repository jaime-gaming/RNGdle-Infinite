import { expect, test } from "./helpers/clock.js";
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
