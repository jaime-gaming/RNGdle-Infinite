import { test as base, expect } from "@playwright/test";

export const test = base.extend({
  context: async ({ context }, use) => {
    let clockHolder = null;
    const origNewPage = context.newPage.bind(context);
    context.newPage = async (...args) => {
      const p = await origNewPage(...args);
      p.__sharedClockHolder = () => clockHolder;
      return p;
    };
    context.__setClockHolder = (p) => {
      clockHolder = p;
    };
    await use(context);
  },
  page: async ({ page, context }, use) => {
    await page.clock.install();
    context.__setClockHolder?.(page);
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
