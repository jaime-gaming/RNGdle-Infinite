import { test, expect } from "@playwright/test";
import {
  applyProgress,
  emptyProgress,
  parseProgress,
} from "../src/progress.js";
import {
  RNGMAS_WEEKS,
  RNGMAS_END,
  WINTER_CABIN_OPENS,
  WINTER_MARKET,
  winterReadyCount,
} from "../src/rngmas.js";
import {
  WINTER_ROLL_CHALLENGES,
  winterRollChallengeHit,
} from "../src/winter-games.js";
import {
  compareSaveRichness,
  encodeCloudSave,
  decodeCloudSave,
} from "../src/cloud-save.js";
import { evaluate } from "./helpers/index.js";
import { testProfile } from "./helpers/progress.js";

const player = () => ({ ...emptyProgress(), profile: testProfile });
const cases = [
  ["ember", 123456, 123457],
  ["frost", 123455, 123456],
  ["golem", 123344, 123456],
  ["newyear", 750000, 749999],
];
for (const [id, hit, miss] of cases) {
  test(`${id} progresses from matching actual online rolls, is saved and claims once`, () => {
    const week = RNGMAS_WEEKS.find((item) => item.id === id);
    const at = week.start + 1000;
    const goal = WINTER_ROLL_CHALLENGES[id].goal;
    const complete = (state, number, n, source) =>
      applyProgress(state, {
        type: "complete",
        id: `${id}-${n}`,
        at,
        cooldownUntil: 0,
        result: evaluate(number),
        ...(source ? { source } : {}),
      });
    expect(winterRollChallengeHit(id, hit)).toBe(true);
    expect(winterRollChallengeHit(id, miss)).toBe(false);
    let state = complete(player(), miss, "miss");
    state = complete(state, hit, "offline", "offline");
    expect(state.rngmas.golems[id].rollMarks).toBe(0);
    for (let n = 0; n < goal; n++) state = complete(state, hit, n);
    expect(state.rngmas.golems[id].rollMarks).toBe(goal);
    state = parseProgress(JSON.stringify(state));
    expect(state.rngmas.golems[id].rollMarks).toBe(goal);
    expect(winterReadyCount(state.rngmas, at)).toBeGreaterThan(0);
    const claimed = applyProgress(state, { type: "claim-winter-week", at });
    expect(claimed.owned).toContain(week.reward);
    expect(() =>
      applyProgress(claimed, { type: "claim-winter-week", at }),
    ).toThrow(/already/);
  });
}

test("legacy puzzle progress is translated proportionally and never retranslated", () => {
  const old = player();
  delete old.rngmas.golems.ember.rollMarks;
  old.rngmas.golems.ember.gameRounds = 5;
  old.rngmas.golems.ember.gameTurns = 9;
  const repaired = parseProgress(JSON.stringify(old));
  expect(repaired.rngmas.golems.ember.rollMarks).toBe(12);
  expect(
    parseProgress(JSON.stringify(repaired)).rngmas.golems.ember.rollMarks,
  ).toBe(12);
  expect(compareSaveRichness(repaired, old)).toBe("local");
});

test("cabin presents have separate persistent receipts, date gates and atomic limits", () => {
  const start = player();
  const action = (giftId, at = WINTER_CABIN_OPENS) => ({
    type: "winter-cabin-gift",
    giftId,
    at,
  });
  expect(() =>
    applyProgress(start, action("ep", WINTER_CABIN_OPENS - 1)),
  ).toThrow(/open/);
  expect(() => applyProgress(start, action("ep", RNGMAS_END))).toThrow(/open/);
  expect(() => applyProgress(start, action("forged"))).toThrow(/Choose/);
  const ep = applyProgress(start, action("ep"));
  expect(ep.balance).toBe(100000);
  expect(ep.rngmas.cabinGifts).toEqual(["ep"]);
  expect(compareSaveRichness(ep, start)).toBe("local");
  const restoredCloud = parseProgress(
    JSON.stringify(decodeCloudSave(encodeCloudSave(ep))),
  );
  expect(restoredCloud.rngmas.cabinGifts).toEqual(["ep"]);
  expect(() => applyProgress(restoredCloud, action("ep"))).toThrow(/already/);
  const otherDevice = applyProgress(start, action("coins"));
  expect(compareSaveRichness(ep, otherDevice)).toBe("incomparable");
  expect(() => applyProgress(ep, action("ep"))).toThrow(/already/);
  const coins = applyProgress(
    parseProgress(JSON.stringify(ep)),
    action("coins"),
  );
  expect(coins.rngmas.snowcoins).toBe(25);
  const gift = applyProgress(coins, action("boost"));
  expect(gift.battlePass.boosts.charges["boost-surge"]).toBe(1);
  const reloaded = parseProgress(JSON.stringify(gift));
  expect(reloaded.rngmas.cabinGift).toBe(true);
  expect(reloaded.rngmas.cabinGifts).toHaveLength(3);
  expect(
    reloaded.history.filter((entry) => entry.type === "winter-cabin"),
  ).toHaveLength(3);
  expect(() => applyProgress(reloaded, action("boost"))).toThrow(/already/);
  const capped = player();
  capped.battlePass.boosts.charges["boost-surge"] = 99;
  expect(() => applyProgress(capped, action("boost"))).toThrow(
    /storage is full/,
  );
  expect(capped.rngmas.cabinGifts).toHaveLength(0);
  const reset = applyProgress(
    { ...gift, ultraRebirths: 3 },
    { type: "fresh-start", at: WINTER_CABIN_OPENS },
  );
  expect(reset.rngmas.cabinGift).toBe(true);
  expect(() => applyProgress(reset, action("ep"))).toThrow(/already/);
  const old = player();
  old.rngmas.cabinGift = true;
  delete old.rngmas.cabinGifts;
  expect(parseProgress(JSON.stringify(old)).rngmas.cabinGifts).toHaveLength(3);
  const malformed = player();
  malformed.rngmas.cabinGift = "true";
  malformed.rngmas.cabinGifts = ["fake", "ep", "ep"];
  expect(parseProgress(JSON.stringify(malformed)).rngmas.cabinGifts).toEqual([
    "ep",
  ]);
  expect(() =>
    applyProgress({ ...start, balance: Number.MAX_SAFE_INTEGER }, action("ep")),
  ).toThrow(/limit/);
});

test("market opens on day one, adds stalls progressively and never closes earlier offers", () => {
  let state = player();
  state.rngmas.snowcoins = state.rngmas.snowcoinsEarned = 300;
  expect(() =>
    applyProgress(state, {
      type: "winter-market-buy",
      id: WINTER_MARKET[2].id,
      at: RNGMAS_WEEKS[0].start,
    }),
  ).toThrow(/not opened/);
  state = applyProgress(state, {
    type: "winter-market-buy",
    id: WINTER_MARKET[0].id,
    at: RNGMAS_WEEKS[0].start,
  });
  state = applyProgress(state, {
    type: "winter-market-buy",
    id: WINTER_MARKET[2].id,
    at: RNGMAS_WEEKS[1].start,
  });
  state = applyProgress(state, {
    type: "winter-market-buy",
    id: WINTER_MARKET[1].id,
    at: RNGMAS_END - 1,
  });
  expect(state.rngmas.marketPurchases).toHaveLength(3);
});
