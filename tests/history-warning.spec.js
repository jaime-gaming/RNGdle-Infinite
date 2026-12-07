import { test, expect } from "./helpers/clock.js";
import { waitForApp } from "./helpers/app.js";
import { seedProgress, testProfile } from "./helpers/progress.js";
import { HISTORY_WARNING } from "../src/history-log.js";
import { allBadgeMetadata } from "../src/infinite-badges.js";

const nearLimitHistory = Array.from(
  { length: HISTORY_WARNING },
  (_, index) => ({
    id: `history-roll-${index}`,
    type: "roll",
    at: index,
    number: index % 1_000_001,
    badges: [],
    ep: 0,
    tier: "trash",
  }),
);

test("low History space is marked with an orange dot in desktop and mobile navigation", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: testProfile,
    discovered: allBadgeMetadata.slice(0, 10).map((badge) => badge.id),
    history: nearLimitHistory,
  });
  await page.goto("/");
  await waitForApp(page);

  const historyTab = page.getByRole("button", {
    name: "History, storage almost full",
  });
  await expect(historyTab).toBeVisible();
  const desktopDot = historyTab.locator(".nav-history-warning-dot");
  await expect(desktopDot).toBeVisible();
  await expect(desktopDot).toHaveCSS("background-color", "rgb(249, 115, 22)");

  await page.setViewportSize({ width: 390, height: 844 });
  const more = page.getByRole("button", {
    name: "More, History storage is almost full",
  });
  await expect(
    more.locator(".mobile-tabbar-dot.is-history-warning"),
  ).toBeVisible();
  await more.click();
  const menu = page.getByRole("menu", { name: "More destinations" });
  const mobileHistory = menu.getByRole("menuitem", {
    name: "History, storage almost full",
  });
  await expect(mobileHistory.locator(".mobile-more-warning")).toBeVisible();
  await expect(mobileHistory.locator(".mobile-more-warning")).toHaveCSS(
    "background-color",
    "rgb(249, 115, 22)",
  );
});

test("home progress links stay textual while Archive Lens upsell looks like a button", async ({
  page,
}) => {
  await page.goto("/");
  await waitForApp(page);
  const progressLink = page.locator(".roll-progress-links button").first();
  await expect(progressLink).toBeVisible();
  await expect(progressLink).toHaveCSS("border-top-style", "none");
  await expect(progressLink).toHaveCSS("text-decoration-line", "underline");

  await page.goto("/history");
  await waitForApp(page);
  const archiveLink = page.getByRole("button", {
    name: "Unlock Archive Lens in the shop",
  });
  await expect(archiveLink).toBeVisible();
  await expect(archiveLink).toHaveCSS("border-top-style", "solid");
});
