import { test, expect } from "@playwright/test";
import { seedWinterSandbox } from "../tools/winter-sandbox-seed.js";
import {
  PROGRESS_KEY,
  PRE_REPAIR_BACKUP_KEY,
  parseProgress,
} from "../src/progress.js";
import { LOCAL_PLAY_KEY } from "../src/local-play.js";
import { SAVE_VAULT_KEY, SAVE_HISTORY_KEY } from "../src/save-vault.js";

function storage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
}

test("sandbox seeds a local test profile only when no existing save or recovery exists", () => {
  const data = storage();
  expect(seedWinterSandbox(data, Date.UTC(2026, 11, 2))).toBe(true);
  const raw = data.getItem(PROGRESS_KEY);
  const profile = parseProgress(raw);
  expect(profile.profile.username).toBe("Sandbox");
  expect(profile.balance).toBe(10000000);
  expect(profile.rngmas.snowcoins).toBe(250);
  expect(data.getItem(LOCAL_PLAY_KEY)).toBe("1");
  expect(seedWinterSandbox(data, Date.UTC(2026, 11, 3))).toBe(false);
  expect(data.getItem(PROGRESS_KEY)).toBe(raw);
  for (const key of [
    PROGRESS_KEY,
    PRE_REPAIR_BACKUP_KEY,
    SAVE_VAULT_KEY,
    SAVE_HISTORY_KEY,
  ]) {
    const saved = storage();
    saved.setItem(key, "existing");
    expect(seedWinterSandbox(saved, Date.UTC(2026, 11, 2))).toBe(false);
    expect(saved.getItem(key)).toBe("existing");
  }
});
