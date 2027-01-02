import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { CHANGELOG } from "../src/changelog.js";
import { RNGMAS_START, RNGMAS_END, RNGMAS_THEME_START } from "../src/rngmas.js";
import { BOOKMARK_LIMIT } from "../src/history-log.js";
import { battlePassSeason, seasonEndFor } from "../src/battle-pass.js";

test("November 28 publication does not bring forward the December event", () => {
  const winterNotes = CHANGELOG.find((entry) => entry.version === "v0.6.1");
  expect(winterNotes.date).toBe("2026-11-28");
  expect(RNGMAS_START).toBe(Date.UTC(2026, 11, 1));
  expect(RNGMAS_THEME_START).toBe(RNGMAS_START);
  expect(RNGMAS_END).toBe(Date.UTC(2027, 0, 3, 0, 0, 0));
  const notes = winterNotes.body.join(" ").toLowerCase();
  expect(notes).toContain("november 28");
  expect(notes).toContain("december 1 at 00:00 utc");
  expect(notes).toContain("missed doors cannot be recovered");
  expect(notes).not.toMatch(/five weekly golems|claimable for three days/);
});

test("the winter pass opens and closes with the RNGmas event", () => {
  // The pass is an event track, not a calendar cadence: it must cover exactly
  // the festival window, with no day of drift in either direction.
  expect(seasonEndFor(2)).toBe(RNGMAS_END);
  const opening = battlePassSeason(RNGMAS_START);
  expect(opening).toMatchObject({ id: "season-2", active: true });
  expect(opening.start).toBe(RNGMAS_START);
  expect(opening.end).toBe(RNGMAS_END);
  expect(battlePassSeason(RNGMAS_END - 1)).toMatchObject({
    id: "season-2",
    active: true,
    ended: false,
  });
  expect(battlePassSeason(RNGMAS_END)).toMatchObject({
    id: "season-2",
    active: false,
    ended: true,
  });
  // Nothing runs before the winter pass: First Light is retired.
  expect(battlePassSeason(RNGMAS_START - 1).upcoming).toBe(true);
});

test("bookmark limits agree across the client, Firestore rules and local permission model", () => {
  const rules = fs.readFileSync("firestore.rules", "utf8");
  const model = fs.readFileSync(
    "tools/cloud-sync-sim/fakes/firestore.mjs",
    "utf8",
  );
  expect(BOOKMARK_LIMIT).toBe(25);
  expect(Number(rules.match(/pins\.size\(\) <= (\d+)/)?.[1])).toBe(
    BOOKMARK_LIMIT,
  );
  expect(Number(model.match(/record\.pins\.length <= (\d+)/)?.[1])).toBe(
    BOOKMARK_LIMIT,
  );
  for (let index = 0; index < BOOKMARK_LIMIT; index++) {
    expect(rules).toContain(`validPinnedRoll(pins[${index}])`);
  }
});
