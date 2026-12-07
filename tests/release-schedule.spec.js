import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { CHANGELOG } from "../src/changelog.js";
import { RNGMAS_START, RNGMAS_END } from "../src/rngmas.js";
import { BOOKMARK_LIMIT } from "../src/history-log.js";
import {
  battlePassSeason,
  passTemporaryThemes,
  seasonEndFor,
} from "../src/battle-pass.js";

test("historical v0.6.1 changelog notes remain preserved verbatim", () => {
  const winterNotes = CHANGELOG.find((entry) => entry.version === "v0.6.1");
  expect(winterNotes.date).toBe("2026-11-28");
  expect(RNGMAS_START).toBe(Date.UTC(2026, 11, 1));
  expect(RNGMAS_END).toBe(Date.UTC(2027, 0, 2));
  const notes = winterNotes.body.join(" ").toLowerCase();
  expect(notes).toContain("november 28");
  expect(notes).toContain("december 1 at 00:00 utc");
  expect(notes).toContain("missed doors cannot be recovered");
  expect(notes).not.toMatch(/five weekly golems|claimable for three days/);
});

test("Season 3 Chests, Chests, Chests! runs January 3–30, 2027 UTC", () => {
  const season3Start = Date.UTC(2027, 0, 3, 0, 0, 0);
  const season3End = Date.UTC(2027, 0, 30, 0, 0, 0);
  expect(seasonEndFor(2)).toBe(RNGMAS_END);
  expect(seasonEndFor(3)).toBe(season3End);
  const opening = battlePassSeason(season3Start);
  expect(opening).toMatchObject({
    id: "season-3",
    name: "Chests, Chests, Chests!",
    accent: "#ff9f1c",
    active: true,
  });
  expect(passTemporaryThemes(3)).toEqual([
    { id: "season-3-pass", label: "Chests, Chests, Chests!" },
  ]);
  expect(opening.start).toBe(season3Start);
  expect(opening.end).toBe(season3End);
  expect(battlePassSeason(season3End - 1)).toMatchObject({
    id: "season-3",
    active: true,
    ended: false,
  });
  expect(battlePassSeason(season3End)).toMatchObject({
    id: "season-3",
    active: false,
    ended: true,
  });
  expect(battlePassSeason(season3Start - 1).upcoming).toBe(true);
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
