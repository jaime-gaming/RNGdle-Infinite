import { test, expect } from "./helpers/clock.js";
import { waitForApp } from "./helpers/app.js";
import { pauseClockAt } from "./helpers/clock.js";
import { mockRandom, showRoll } from "./helpers/random-roll.js";
import { seedProgress } from "./helpers/progress.js";
import {
  pushToast,
  REPEAT_LIMIT,
  removeToast,
  toastFrom,
  toastLife,
  TOAST_LIMIT,
} from "../src/toasts.js";
import { freshRareBadges, newlyReady } from "../src/notice-rules.js";
import {
  activeTaskIds,
  emptyTasks,
  recordTally,
  TASK_METRICS,
} from "../src/tasks.js";
import { badgeMetadata } from "../src/roll-data.js";

const zeroCounts = () =>
  Object.fromEntries(TASK_METRICS.map((metric) => [metric, 0]));

test("a notice is a line, or a kinded card with an optional title and action", () => {
  expect(toastFrom("Saved.")).toMatchObject({ kind: "info", text: "Saved." });
  expect(toastFrom("   ")).toBeNull();
  expect(toastFrom({ kind: "nope", text: "x" })).toMatchObject({
    kind: "info",
  });
  expect(toastFrom({ kind: "reward", title: "", text: "" })).toBeNull();

  expect(
    toastFrom({ kind: "milestone", text: "x", action: { label: "Open" } })
      .action,
  ).toBeNull();
  expect(
    toastFrom({
      kind: "milestone",
      text: "x",
      action: { label: "Open", onSelect: () => {} },
    }).action.label,
  ).toBe("Open");
});

test("the same notice twice is one card counted twice, and the oldest leaves past the limit", () => {
  let list = [];
  list = pushToast(list, { kind: "reward", title: "+5 EP", text: "A" }, 1);
  list = pushToast(list, { kind: "reward", title: "+5 EP", text: "A" }, 2);
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ count: 2, stamp: 2 });

  // A retrying action that fails for hours must not climb forever: the counter
  // saturates at REPEAT_LIMIT instead of showing ×23000.
  let storm = [];
  for (let i = 0; i < 500; i += 1)
    storm = pushToast(
      storm,
      { kind: "warning", title: "Still working", text: "Trying again." },
      i,
    );
  expect(storm).toHaveLength(1);
  expect(storm[0].count).toBe(REPEAT_LIMIT);
  expect(storm[0].count).toBeLessThan(100);

  for (let i = 0; i < TOAST_LIMIT; i++)
    list = pushToast(list, `Notice ${i}`, 10 + i);
  expect(list).toHaveLength(TOAST_LIMIT);
  expect(list.map((item) => item.id)).not.toContain(1);
  expect(removeToast(list, list[0].id)).toHaveLength(TOAST_LIMIT - 1);
});

test("a notice stays long enough to read, and never past its cap", () => {
  const info = toastLife({ kind: "info", text: "Short." });
  const warning = toastLife({ kind: "warning", text: "Short." });
  expect(warning).toBeGreaterThan(info);
  const longer = toastLife({ kind: "info", text: "x".repeat(200) });
  expect(longer).toBeGreaterThan(info);
  expect(toastLife({ kind: "error", text: "x".repeat(2000) })).toBe(10000);
});

test("a rise in claimable tasks is news, a fall is not", () => {
  expect(newlyReady(0, 2)).toBe(2);
  expect(newlyReady(2, 2)).toBe(0);
  expect(newlyReady(2, 0)).toBe(0);
});

test("only an Epic-or-better badge newly found is worth a notice", () => {
  const all = [...badgeMetadata.values()];
  const epic = all.find((badge) => badge.rarity === "epic");
  const common = all.find((badge) => badge.rarity === "common");
  expect(epic && common).toBeTruthy();
  const lookup = (id) => badgeMetadata.get(id);
  expect(
    freshRareBadges([], [epic.id, common.id, "not-a-badge"], lookup).map(
      (badge) => badge.id,
    ),
  ).toEqual([epic.id]);

  expect(freshRareBadges([epic.id], [epic.id], lookup)).toEqual([]);
});

test("a roll that finishes a task posts a notice that opens the Tasks page", async ({
  page,
}) => {
  const noon = (offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    date.setHours(12, 0, 0, 0);
    return date.getTime();
  };
  let when = null;
  for (let offset = 1; offset < 60 && when === null; offset++)
    if (
      activeTaskIds(emptyTasks(), "daily", noon(offset)).includes("daily-rolls")
    )
      when = noon(offset);
  expect(when).not.toBeNull();
  const tasks = recordTally(emptyTasks(), { ...zeroCounts(), rolls: 9 }, when);
  await mockRandom(page, [12345]);
  await seedProgress(page, { tasks });
  await page.goto("/");
  await waitForApp(page);
  await expect(
    page.getByRole("button", { name: "GENERATE", exact: true }),
  ).toBeEnabled();
  await page.clock.pauseAt(new Date(when));
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();

  for (let step = 0; step < 300; step++) {
    const done = await page.evaluate(
      () =>
        document.querySelector(".roll-experience")?.dataset.phase ===
        "complete",
    );
    if (done) break;
    await page.clock.runFor(250);
  }

  const notice = page.locator("article.toast", {
    hasText: "ready to claim",
  });
  await expect(notice).toBeVisible();
  await page.clock.resume();
  await notice.getByRole("button", { name: "Open Tasks" }).click();
  await waitForApp(page);
  await expect(
    page.getByRole("heading", { name: "Tasks", exact: true }),
  ).toBeVisible();
});

test("an Epic badge found while the roll is off the roll page posts a notice that opens Badges", async ({
  page,
}) => {
  await mockRandom(page, [13589]);
  await seedProgress(page, {});
  await page.goto("/");
  await waitForApp(page);
  await expect(
    page.getByRole("button", { name: "GENERATE", exact: true }),
  ).toBeEnabled();
  await pauseClockAt(page, new Date(Date.now() + 1000));
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();

  await page.getByRole("button", { name: "Shop", exact: true }).click();
  for (let step = 0; step < 300; step++) {
    const done = await page.evaluate(
      () =>
        document.querySelector(".roll-experience")?.dataset.phase ===
        "complete",
    );
    if (done) break;
    await page.clock.runFor(250);
  }
  const notice = page.locator("article.toast", {
    hasText: "Epic badge found",
  });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("Ascension");
  await notice.getByRole("button", { name: "Open Badges" }).click();
  await expect(page).toHaveURL(/badges/);
});

test("an Epic badge found on the roll page itself posts no notice, since the result shows it", async ({
  page,
}) => {
  await mockRandom(page, [13589]);
  await seedProgress(page, {});
  await page.goto("/");
  await waitForApp(page);
  await expect(
    page.getByRole("button", { name: "GENERATE", exact: true }),
  ).toBeEnabled();
  await pauseClockAt(page, new Date(Date.now() + 1000));
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  for (let step = 0; step < 300; step++) {
    const done = await page.evaluate(
      () =>
        document.querySelector(".roll-experience")?.dataset.phase ===
        "complete",
    );
    if (done) break;
    await page.clock.runFor(250);
  }
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-phase",
    "complete",
  );
  await expect(
    page.locator("article.toast", { hasText: "Epic badge found" }),
  ).toHaveCount(0);
});

import { BOOKMARK_LIMIT } from "../src/progress.js";

test("a repeated error notice revives the card instead of inheriting its exit timer", async ({
  page,
}) => {
  await pauseClockAt(page, Date.UTC(2027, 0, 10, 12));
  const message = `You can keep up to ${BOOKMARK_LIMIT} bookmarked rolls. Remove one first.`;
  const history = Array.from({ length: BOOKMARK_LIMIT + 1 }, (_, i) => ({
    id: `roll:${i + 1}`,
    type: "roll",
    at: 1700000000000 + i * 1000,
    number: 1000 + i,
    tier: "common",
    ep: 100,
    badges: [],
  }));
  await seedProgress(page, {
    profile: { id: "t1", username: "Tester", createdAt: 1700000000000 },
    history,
    bookmarks: history.slice(0, BOOKMARK_LIMIT).map((r) => r.id),
    balance: 1000,
    totalEarned: 1000,
  });
  await page.goto("/history");
  await waitForApp(page);
  const unpinnedBookmark = page.getByRole("button", {
    name: `Bookmark roll ${1000 + BOOKMARK_LIMIT}`,
  });
  await unpinnedBookmark.evaluate((button) => button.click());
  const notice = page.locator('.toast[data-kind="error"]');
  await expect(notice).toContainText(message);
  const life = toastLife({ kind: "error", text: message });

  await page.clock.runFor(life);
  await expect(notice).toHaveClass(/is-leaving/);

  await unpinnedBookmark.evaluate((button) => button.click());
  await expect(notice).not.toHaveClass(/is-leaving/);
  await expect(notice.locator(".toast-count")).toHaveText("×2");
  await page.clock.runFor(300);
  await expect(notice).toBeVisible();
  await expect(notice.locator(".toast-count")).toHaveText("×2");
});

test("a failure shows its own mark and alert role, and never the tick of a finished action", async ({
  page,
}) => {
  await pauseClockAt(page, Date.UTC(2027, 0, 10, 12));
  const history = Array.from({ length: BOOKMARK_LIMIT + 1 }, (_, i) => ({
    id: `roll:${i + 1}`,
    type: "roll",
    at: 1700000000000 + i * 1000,
    number: 1000 + i,
    tier: "common",
    ep: 100,
    badges: [],
  }));
  await seedProgress(page, {
    profile: { id: "t1", username: "Tester", createdAt: 1700000000000 },
    history,
    bookmarks: history.slice(0, BOOKMARK_LIMIT).map((r) => r.id),
    balance: 1000,
    totalEarned: 1000,
  });
  await page.goto("/history");
  await waitForApp(page);
  await page
    .getByRole("button", { name: `Bookmark roll ${1000 + BOOKMARK_LIMIT}` })
    .click();
  const failure = page.locator('.toast[data-kind="error"]');
  await expect(failure).toContainText(
    `keep up to ${BOOKMARK_LIMIT} bookmarked rolls`,
  );
  await expect(failure).toHaveAttribute("role", "alert");
  await expect(failure.locator(".toast-mark svg")).toHaveClass(
    /lucide-circle-alert/,
  );
  await expect(failure.locator(".toast-mark svg")).not.toHaveClass(
    /lucide-check/,
  );
});
