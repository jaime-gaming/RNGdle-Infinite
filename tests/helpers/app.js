import { expect } from "@playwright/test";

export async function waitForApp(page) {
  if (page.__clockPaused) {
    await page.clock.resume();
    page.__clockPaused = false;
  }
  await expect(page.locator(".header")).toBeVisible();
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".page-loading")).toHaveCount(0);
  await expect(page.locator(".loading-screen")).toHaveCount(0);
  const pauseAt = page.__clockPauseAt;
  if (pauseAt && !page.__clockPaused) {
    const live = await page.evaluate(() => Date.now());
    if (pauseAt.getTime() >= live) await page.clock.pauseAt(pauseAt);
    else {
      await page.clock.pauseAt(new Date(live + 1000));
      await page.clock.setSystemTime(pauseAt);
    }
    page.__clockPaused = true;
  }
}
