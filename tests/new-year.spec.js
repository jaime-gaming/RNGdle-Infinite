import { test, expect } from "@playwright/test";
import {
  NEW_YEAR_EVE,
  NEW_YEAR_END,
  NEW_YEAR_HOURS,
  newYearHour,
  newYearMultiplier,
  newYearIsToday,
  newYearVisible,
  newYearStartsInMs,
} from "../src/new-year.js";

const HOUR = 60 * 60 * 1000;
const at = (hour, minute = 0) =>
  NEW_YEAR_EVE + hour * HOUR + minute * 60 * 1000;

test("the New Year's Eve window is the whole of 31 December UTC", () => {
  expect(NEW_YEAR_EVE).toBe(Date.UTC(2026, 11, 31));
  expect(NEW_YEAR_END).toBe(Date.UTC(2027, 0, 1));
  expect(NEW_YEAR_END - NEW_YEAR_EVE).toBe(24 * HOUR);
  expect(newYearIsToday(NEW_YEAR_EVE)).toBe(true);
  expect(newYearIsToday(NEW_YEAR_END - 1)).toBe(true);
  expect(newYearIsToday(NEW_YEAR_END)).toBe(false);
  expect(newYearIsToday(NEW_YEAR_EVE - 1)).toBe(false);
});

test("every UTC hour has its own slot, in order, with a rising multiplier", () => {
  expect(NEW_YEAR_HOURS).toHaveLength(24);
  NEW_YEAR_HOURS.forEach((entry, index) => {
    expect(entry.hour).toBe(index);
    expect(entry.name.length).toBeGreaterThan(0);
    expect(entry.mult).toBeGreaterThanOrEqual(1);
    if (index > 0)
      expect(entry.mult).toBeGreaterThanOrEqual(NEW_YEAR_HOURS[index - 1].mult);
  });
  // The last hour is the peak: the banner counts down to midnight.
  expect(NEW_YEAR_HOURS.at(-1).mult).toBe(
    Math.max(...NEW_YEAR_HOURS.map((entry) => entry.mult)),
  );
});

test("the slot covers exactly one hour and reports the next one", () => {
  const first = newYearHour(at(0));
  expect(first.active).toBe(true);
  expect(first.hour).toBe(0);
  expect(first.startsAt).toBe(NEW_YEAR_EVE);
  expect(first.endsAt).toBe(at(1));
  expect(first.endsInMs).toBe(HOUR);
  expect(first.next.hour).toBe(1);

  // Last minute of the first slot still belongs to the first slot.
  expect(newYearHour(at(0, 59)).entry.hour).toBe(0);

  const last = newYearHour(at(23, 59));
  expect(last.hour).toBe(23);
  expect(last.next).toBe(null);
  expect(last.endsAt).toBe(NEW_YEAR_END);
});

test("outside the day no event runs and the multiplier is neutral", () => {
  for (const at of [NEW_YEAR_EVE - HOUR, NEW_YEAR_END, NEW_YEAR_END + HOUR]) {
    const slot = newYearHour(at);
    expect(slot.active).toBe(false);
    expect(slot.mult).toBe(1);
    expect(slot.entry).toBe(null);
    expect(newYearMultiplier(at)).toBe(1);
  }
});

test("a roll keeps the rate of the hour it was rolled in", () => {
  // Rolled at 22:30 (×5), credited at 00:05 after the day closed: still ×5.
  const rolledAt = at(22, 30);
  const settledAt = NEW_YEAR_END + 5 * 60 * 1000;
  expect(newYearMultiplier(settledAt, rolledAt)).toBe(
    newYearHour(rolledAt).mult,
  );
  expect(newYearMultiplier(settledAt, rolledAt)).toBeGreaterThan(1);
});

test("the banner appears only on the day before and during the event", () => {
  expect(newYearVisible(NEW_YEAR_EVE - 24 * HOUR)).toBe(true);
  expect(newYearVisible(NEW_YEAR_EVE - 24 * HOUR - 1)).toBe(false);
  expect(newYearVisible(at(12))).toBe(true);
  expect(newYearVisible(NEW_YEAR_END)).toBe(false);
  expect(newYearStartsInMs(NEW_YEAR_EVE - 3 * HOUR)).toBe(3 * HOUR);
  expect(newYearStartsInMs(at(5))).toBe(0);
});
