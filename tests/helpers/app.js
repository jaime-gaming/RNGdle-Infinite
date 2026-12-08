import { expect } from "@playwright/test";

export async function waitForApp(page) {
  const holder = page.__clockPaused
    ? page
    : page.__sharedClockHolder?.()?.__clockPaused
      ? page.__sharedClockHolder()
      : null;
  if (holder) {
    await holder.clock.resume();
    holder.__clockPaused = false;
  }
  await expect(page.locator(".header")).toBeVisible();
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".page-loading")).toHaveCount(0);
  await expect(page.locator(".loading-screen")).toHaveCount(0);
  const target = page.__clockPauseAt ? page : holder;
  if (target && !target.__clockPaused) {
    const live = await target.evaluate(() => Date.now());
    const explicitPauseAt = page.__clockPauseAt;
    page.__clockPauseAt = null;
    if (explicitPauseAt) {
      if (explicitPauseAt.getTime() >= live + 50) {
        await target.clock.pauseAt(explicitPauseAt);
      } else {
        await target.clock.pauseAt(new Date(live + 100));
        await target.clock.setSystemTime(explicitPauseAt);
      }
    } else {
      await target.clock.pauseAt(new Date(live + 100));
    }
    target.__clockPaused = true;
  }
}
