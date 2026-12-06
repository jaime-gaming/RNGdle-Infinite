import { chooseTheme } from "./helpers/appearance.js";
import { waitForApp } from "./helpers/app.js";
import { test, expect } from "./helpers/clock.js";
import { seedProgress } from "./helpers/progress.js";
import { allBadgeMetadata as metadata } from "../src/infinite-badges.js";

test("home, random roll, cooldown, and badge breakdown", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await waitForApp(page);
  await expect(
    page.getByRole("heading", {
      name: "One number. What will yours be?",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", { name: /COOLDOWN IN|NEXT ROLL IN/ }),
  ).toBeDisabled();
  await expect(page.locator(".badge-summary")).toContainText("badges earned");
  await expect(
    page.locator(".history-card, .result-secondary-actions"),
  ).toHaveCount(0);
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "true",
  );
  await page.clock.fastForward(105100);
  await expect(page.getByRole("button", { name: "ROLL AGAIN" })).toBeEnabled({
    timeout: 8000,
  });
  expect(errors).toEqual([]);
});

test("badge catalogue filters and details", async ({ page }) => {
  await seedProgress(page, { discovered: metadata.map((b) => b.id) });
  await page.goto("/#badges");
  await waitForApp(page);
  await page.getByRole("textbox", { name: "Search badges" }).fill("Exact Leet");
  await expect(page.locator(".badge-card")).toHaveCount(1);
  await page.locator(".badge-card").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Exact Leet" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.getByRole("button", { name: "Mythic", exact: true }).click();
  const rarities = await page
    .locator(".badge-card .rarity-label")
    .allTextContents();
  expect(rarities.length).toBeGreaterThan(20);
  expect(rarities.every((r) => r === "Mythic")).toBe(true);
  await page
    .getByRole("textbox", { name: "Search badges" })
    .fill("no such badge 12345");
  await expect(
    page.getByRole("heading", { name: "No badges found" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  expect(await page.locator(".badge-card").count()).toBeGreaterThan(200);
});

test("navigation, themes, help and local signup", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  await chooseTheme(page, "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await waitForApp(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page
    .getByRole("button", { name: "How to play", exact: true })
    .first()
    .click();

  await expect(page.locator(".roll-view")).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "How to play", level: 1 }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to rolling" }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".profile-page")).toBeVisible();
  await page.getByRole("textbox", { name: "Username" }).fill("LuckyPlayer");
  await page.getByRole("button", { name: "Start saving my progress" }).click();
  await expect(
    page.getByRole("heading", { name: "Your profile, LuckyPlayer" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Change profile name" }).click();
  await page.locator("#profile-rename-input").fill("LuckyRenamed");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(
    page.getByRole("heading", { name: "Your profile, LuckyRenamed" }),
  ).toBeVisible();
  await expect(page.getByTestId("cloud-migration-note")).toContainText(
    "saved on this device",
  );
  await page.getByRole("button", { name: "Continue playing" }).click();
  await expect(
    page.getByRole("navigation").getByRole("button", { name: "Leaderboard" }),
  ).toHaveCount(0);
  await page.goto("/#leaderboard");
  await waitForApp(page);
  await expect(page.locator(".roll-view")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Global leaderboard" }),
  ).toHaveCount(0);
});

test("desktop and mobile layouts do not overflow", async ({ page }) => {
  for (const width of [1440, 768, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const hash of [
      "",
      "#badges",
      "#shop",
      "#history",
      "#leaderboard",
      "#profile",
      "#rebirth",
      "#changelog",
      "#settings",
      "#about",
    ]) {
      await page.goto("/" + hash);
      await waitForApp(page);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await waitForApp(page);
  await page.screenshot({
    path: "test-results/home-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "test-results/home-mobile.png",
    fullPage: true,
  });
});

test("the phone header carries the game logo in the middle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await waitForApp(page);
  const logo = await page.locator(".wordmark").boundingBox();
  const header = await page.locator(".header").boundingBox();
  const controls = await page.locator(".header-right").boundingBox();

  expect(
    Math.round(logo.x + logo.width / 2 - (header.x + header.width / 2)),
  ).toBe(0);
  expect(logo.x + logo.width).toBeLessThanOrEqual(controls.x);
  await page.setViewportSize({ width: 320, height: 800 });
  const smallLogo = await page.locator(".wordmark").boundingBox();
  const discord = await page.locator(".header-discord").boundingBox();
  const smallControls = await page.locator(".header-right").boundingBox();
  // The mark rides beside the title (left of it) without overlapping it, and
  // the title never runs into the right-hand controls.
  expect(discord.x + discord.width).toBeLessThanOrEqual(smallLogo.x + 1);
  expect(smallLogo.x + smallLogo.width).toBeLessThanOrEqual(smallControls.x);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await waitForApp(page);
  const wide = await page.locator(".wordmark").boundingBox();
  expect(wide.x).toBeLessThan(120);
});
