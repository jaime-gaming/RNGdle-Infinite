import { test as base, expect } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.install();
    await use(page);
  },
});

export { expect };

export async function pauseClockAt(page, time) {
  const at = time instanceof Date ? time : new Date(time);
  page.__clockPauseAt = at;
  if (page.url() === "about:blank") {
    await page.clock.setSystemTime(new Date(at.getTime() - 60_000));
    page.__clockPaused = false;
    return;
  }
  const live = await page.evaluate(() => Date.now());

  if (at.getTime() >= live) await page.clock.pauseAt(at);
  else {
    await page.clock.pauseAt(new Date(live + 1000));
    await page.clock.setSystemTime(at);
  }
  page.__clockPaused = true;
}
