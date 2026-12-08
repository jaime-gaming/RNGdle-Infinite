import { test, expect } from "./helpers/clock.js";
import { waitForApp } from "./helpers/app.js";
import { pauseClockAt } from "./helpers/clock.js";
import {
  emptyProgress,
  parseProgress,
  parseAndRepairProgress,
  applyProgress,
  recoverUnsavedRolls,
  walletMultiplier,
  HISTORY_LIMIT,
  PROGRESS_KEY,
} from "../src/progress.js";
import {
  BADGE_TOTAL,
  REBIRTH_STARTER_EP,
  REBIRTH_STEPS,
  REBIRTH_TOTAL,
  REBIRTH_VISIBLE_AT,
  SURPLUS_BANKED_EP_STEP,
  ULTRA_STARTER_EP,
  cycleEarnedEp,
  cycleStarterEp,
  discoveredCount,
  rebirthBlocker,
  rebirthRequirement,
  rebirthSurplus,
  surplusMultiplier,
  ultraRebirthAvailable,
  ultraRebirthBlocker,
  ultraRebirthRequirement,
} from "../src/rebirth.js";
import { cooldownFraction, parseCooldownWindow } from "../src/cooldown.js";
import { allBadgeMetadata } from "../src/infinite-badges.js";
import { shopProducts } from "../src/shop-data.js";
import { rollReceipt } from "../src/gameplay-loop.js";
import { skillForPet, skillSlots } from "../src/skills.js";
import { seedProgress, testProfile } from "./helpers/progress.js";
import { evaluate } from "./helpers/index.js";
import { mockRandom } from "./helpers/random-roll.js";
import { readSavedProgress } from "./helpers/save.js";

const ids = allBadgeMetadata.map((b) => b.id);
const auraIds = shopProducts.filter((p) => p.kind === "aura").map((p) => p.id);
const saved = (p) => readSavedProgress(p);

async function settledSave(page) {
  let last = JSON.stringify(await saved(page));
  for (let attempt = 0; attempt < 20; attempt++) {
    await page.waitForTimeout(100);
    const next = JSON.stringify(await saved(page));
    if (next === last) return JSON.parse(next);
    last = next;
  }
  return JSON.parse(last);
}
const nav = (p, name) =>
  p.getByRole("navigation").getByRole("button", { name, exact: true }).click();
const state = (extra = {}) => ({
  ...emptyProgress(),
  profile: testProfile,
  discovered: ids,
  balance: 50000000,
  totalEarned: 50000000,
  owned: shopProducts.map((p) => p.id),
  equipped: "prism",
  flywheelCharge: 4,
  goalId: null,
  ...extra,
});
const action = { type: "rebirth", expectedRebirths: 0, at: 200000 };

const earned = (ep, at = 150000) => [
  {
    id: `ep:${at}:${ep}`,
    type: "roll",
    at,
    number: 604827,
    tier: "godly",
    ep,
    badges: [],
  },
];
const funded = (extra = {}) => state({ history: earned(35000000), ...extra });
async function confirm(p) {
  await p
    .getByRole("region", { name: "Rebirth", exact: true })
    .getByRole("button", { name: "Rebirth", exact: true })
    .click();
}
const scale = (p) =>
  p
    .locator(".cooldown-fill")
    .evaluate((e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).a);
async function start(p, extra = {}) {
  await seedProgress(p, extra);
  await mockRandom(p, [604827]);
  await pauseClockAt(p, new Date(Date.now() + 1000));
  await p.goto("/");
  await waitForApp(p);
  await p.locator(".generate").click();
  await expect.poll(async () => !!(await saved(p)).pendingRoll).toBe(true);
}

test("the ladder climbs in badges and in EP, from a fifth of the collection", () => {
  expect(BADGE_TOTAL).toBe(242);

  expect(REBIRTH_VISIBLE_AT).toBe(49);
  expect(REBIRTH_STEPS).toEqual([
    { badges: 0.25, ep: 1250000 },
    { badges: 0.3, ep: 2800000 },
    { badges: 0.35, ep: 5500000 },
    { badges: 0.4, ep: 9500000 },
    { badges: 0.44, ep: 14500000 },
    { badges: 0.48, ep: 22000000 },
  ]);
  expect(REBIRTH_TOTAL).toBe(6);
  expect(rebirthRequirement(0)).toEqual({
    rebirth: 1,
    percent: 25,
    badges: 61,
    ep: 1250000,
  });
  expect(rebirthRequirement(1)).toEqual({
    rebirth: 2,
    percent: 30,
    badges: 73,
    ep: 2800000,
  });
  expect(rebirthRequirement(2).badges).toBe(85);
  expect(rebirthRequirement(3).badges).toBe(97);
  expect(rebirthRequirement(4).badges).toBe(107);
  expect(rebirthRequirement(5)).toEqual({
    rebirth: 6,
    percent: 48,
    badges: 117,
    ep: 22000000,
  });
  expect(rebirthRequirement(6)).toBeNull();

  expect(ultraRebirthRequirement()).toEqual({
    percent: 50,
    badges: 121,
    ep: 30000000,
  });

  for (let step = 1; step < REBIRTH_TOTAL; step++) {
    expect(rebirthRequirement(step).badges).toBeGreaterThan(
      rebirthRequirement(step - 1).badges,
    );
    expect(rebirthRequirement(step).ep).toBeGreaterThan(
      rebirthRequirement(step - 1).ep,
    );
  }

  expect(
    discoveredCount({ ...state(), discovered: Array(242).fill(ids[0]) }),
  ).toBe(1);

  const below = { ...funded(), discovered: ids.slice(0, 60) };
  expect(rebirthBlocker(below, 200000)).toMatch(/Discover 61 badges \(25%\)/);
  expect(() => applyProgress(below, action)).toThrow(/Discover/);

  const short = {
    ...state(),
    discovered: ids.slice(0, 61),
    history: earned(40000),
  };
  expect(cycleEarnedEp(short)).toBe(40000);
  expect(rebirthBlocker(short, 200000)).toMatch(
    /Earn 1,250,000 EP this cycle to rebirth\. 1,210,000 to go\./,
  );
  expect(() => applyProgress(short, action)).toThrow(/Earn 1,250,000 EP/);

  const met = {
    ...state(),
    discovered: ids.slice(0, 61),
    history: earned(1250000),
    balance: 0,
  };
  expect(rebirthBlocker(met, 200000)).toBe("");
  const paid = applyProgress(met, action);
  expect(paid.rebirths).toBe(1);
  expect(paid.history.at(-1)).toMatchObject({ cost: 1250000 });

  expect(() =>
    applyProgress({ ...funded(), pendingRoll: { id: "pending" } }, action),
  ).toThrow("committed");
  expect(() =>
    applyProgress({ ...funded(), offline: { batch: { id: "batch" } } }, action),
  ).toThrow("committed");
  expect(() =>
    applyProgress({ ...funded(), cooldownUntil: 200001 }, action),
  ).toThrow("cooldown");
  expect(() =>
    applyProgress(
      { ...funded(), rebirths: 1, discovered: ids.slice(0, 72) },
      {
        ...action,
        expectedRebirths: 1,
      },
    ),
  ).toThrow(/Discover 73 badges \(30%\)/);
  expect(() =>
    applyProgress(
      { ...state(), rebirths: 1, discovered: ids.slice(0, 73) },
      {
        ...action,
        expectedRebirths: 1,
      },
    ),
  ).toThrow(/Earn 2,800,000 EP/);
  expect(rebirthBlocker(funded(), 200000)).toBe("");
  expect(() => applyProgress({ ...funded(), rebirths: 1 }, action)).toThrow(
    "older cycle",
  );
});

test("cycle EP survives history pruning and historical tiers follow the scoring table", () => {
  const result = evaluate(604827);
  const online = applyProgress(state(), {
    type: "complete",
    id: "online-cycle-roll",
    at: 1,
    cooldownUntil: 0,
    result,
  });
  expect(online.cycleEarnedEP).toBe(result.totalEP);
  const offline = applyProgress(state(), {
    type: "complete",
    id: "offline-cycle-roll",
    source: "offline",
    at: 1,
    cooldownUntil: 0,
    result,
  });
  expect(offline.cycleEarnedEP).toBe(result.totalEP);

  const history = Array.from({ length: HISTORY_LIMIT }, (_, index) => ({
    id: `cycle-roll-${index}`,
    type: "roll",
    at: index,
    number: 1,
    tier: "trash",
    ep: 1,
    badges: [],
  }));
  const progress = {
    ...state(),
    history,
    cycleEarnedEP: 7000000,
  };
  expect(cycleEarnedEp(progress)).toBe(7000000);
  expect(parseProgress(JSON.stringify(progress)).cycleEarnedEP).toBe(7000000);

  const legacy = { ...progress };
  delete legacy.cycleEarnedEP;
  expect(parseProgress(JSON.stringify(legacy)).cycleEarnedEP).toBe(
    HISTORY_LIMIT,
  );

  const tiers = parseProgress(
    JSON.stringify({
      ...emptyProgress(),
      history: [
        {
          id: "stale-high-tier",
          type: "roll",
          at: 1,
          number: 1,
          tier: "common",
          ep: 500000,
          badges: [],
        },
        {
          id: "stale-low-tier",
          type: "roll",
          at: 2,
          number: 1,
          tier: "godly",
          ep: 1,
          badges: [],
        },
      ],
    }),
  );
  expect(tiers.history.map((event) => event.tier)).toEqual(["godly", "trash"]);
});

test("rebirth resets non-aura purchases, companions and wallet but keeps every owned aura and the account's history", () => {
  const old = applyProgress(
    { ...state(), discovered: [] },
    {
      type: "complete",
      id: "old",
      at: 1000,
      cooldownUntil: 106000,
      result: evaluate(604827),
    },
  );

  const banked = {
    ...old,
    history: old.history.map((event) =>
      event.type === "roll" ? { ...event, ep: 1350000, tier: "godly" } : event,
    ),
  };
  const before = {
    ...banked,
    owned: [
      "quickwind-1",
      "starfall",
      "flywheel",
      "surge",
      "skill-bay-1",
      "static",
      "bitstorm",
    ],
    equipped: "static",
    discovered: ids,
    pets: ["pebble"],
    activePet: "pebble",
    skills: ["surge"],
    equippedSkills: ["surge"],
    skillCharge: { surge: 4 },
    receipts: ["old"],
  };
  const next = applyProgress(before, action);
  expect(next).toMatchObject({
    profile: testProfile,
    rebirths: 1,
    receipts: ["old"],

    balance: REBIRTH_STARTER_EP + 50000,
    totalEarned: before.totalEarned + REBIRTH_STARTER_EP + 50000,
    cycleEarnedEP: 0,
    owned: ["starfall", "static", "bitstorm"],
    equipped: "static",
    discovered: [],
    pets: [],
    activePet: "none",
    flywheelCharge: 0,
    goalId: null,
    pendingRoll: null,
    cooldownUntil: 0,
    cooldownWindow: null,
    offline: null,
    skillCharge: {},
  });

  expect(next.skills).toEqual(["reborn-drive"]);
  expect(next.equippedSkills).toEqual(["reborn-drive"]);

  expect(next.history.map((e) => e.type)).toEqual([
    "roll",
    "unlock",
    "rebirth",
  ]);
  expect(next.history.at(-1)).toMatchObject({
    type: "rebirth",
    count: 1,
    skill: "reborn-drive",
    grant: REBIRTH_STARTER_EP + 50000,
  });

  expect(next.surplusBanked).toBe(0);
  expect(parseProgress(JSON.stringify(next))).toEqual(next);
  expect(recoverUnsavedRolls(next, before)).toBe(next);
  expect(rollReceipt(next)).toBeNull();

  expect(next.pendingRoll).toBeNull();
  expect(next.history.some((e) => e.id === "old")).toBe(true);

  const repeated = applyProgress(next, {
    type: "complete",
    id: "new-cycle",
    at: 300000,
    cooldownUntil: 405000,
    result: evaluate(604827),
  });
  expect(repeated.discovered).toHaveLength(evaluate(604827).badges.length);
  expect(repeated.history.at(-1).type).toBe("unlock");
});

test("every rung of the ladder grants its own skill, and the last one opens the ultra-rebirth", () => {
  let progress = {
    ...funded(),
    pets: ["moth"],
    activePet: "moth",
    skills: ["surge", "trail"],
    equippedSkills: ["surge", "trail"],
    owned: [...shopProducts.map((p) => p.id)],
  };
  const granted = [];
  let banked = 0;
  const expectedPercents = [25, 30, 35, 40, 44, 48];
  for (let step = 0; step < REBIRTH_TOTAL; step++) {
    const requirement = rebirthRequirement(step);
    expect(requirement.percent).toBe(expectedPercents[step]);
    expect(discoveredCount(progress)).toBeGreaterThanOrEqual(
      requirement.badges,
    );

    expect(cycleEarnedEp(progress)).toBeGreaterThanOrEqual(requirement.ep);
    const overshoot = rebirthSurplus(cycleEarnedEp(progress), requirement.ep);
    const next = applyProgress(progress, {
      type: "rebirth",
      expectedRebirths: step,
      at: 200000 + step,
      eventId: `r${step + 1}`,
    });
    expect(next.rebirths).toBe(step + 1);

    expect(next.history).toHaveLength(2 * (step + 1));
    expect(next.history.at(-1)).toMatchObject({
      type: "rebirth",
      count: step + 1,
      cost: requirement.ep,
    });

    const following = rebirthRequirement(next.rebirths);
    if (following) {
      expect(following.badges).toBeGreaterThan(requirement.badges);
      expect(following.badges).toBeLessThanOrEqual(requirement.badges + 12);
      expect(following.percent).toBeGreaterThan(requirement.percent);
      expect(following.ep).toBeGreaterThan(requirement.ep);
    }
    expect(discoveredCount(next)).toBe(0);

    expect(next.owned).toEqual(auraIds);
    expect(next.equipped).toBe("prism");
    expect(next.pets).toEqual([]);

    expect(overshoot.surplus).toBeGreaterThan(0);
    expect(next.balance).toBe(
      REBIRTH_STARTER_EP * (step + 1) + overshoot.starterBonus,
    );
    banked += Math.round(overshoot.bankedBonus * 100);
    expect(next.surplusBanked).toBe(banked);
    if (next.history.at(-1).skill) granted.push(next.history.at(-1).skill);
    progress = {
      ...next,
      discovered: ids,
      history: [...next.history, ...earned(35000000, 160000 + step)],
    };
  }
  expect(granted).toHaveLength(REBIRTH_TOTAL);
  expect(new Set(granted).size).toBe(REBIRTH_TOTAL);
  for (const id of granted) expect(progress.skills).toContain(id);

  expect(progress.owned).toEqual(auraIds);
  expect(skillSlots(progress.owned)).toBe(2);
  expect(progress.equippedSkills).toHaveLength(REBIRTH_TOTAL);
  for (const id of granted) expect(progress.equippedSkills).toContain(id);
  expect(progress.skills).toHaveLength(REBIRTH_TOTAL);

  expect(rebirthRequirement(REBIRTH_TOTAL)).toBeNull();
  expect(
    rebirthBlocker({ ...progress, rebirths: REBIRTH_TOTAL }, 300000),
  ).toMatch(/ladder is complete/);
  expect(
    ultraRebirthBlocker({ ...progress, rebirths: REBIRTH_TOTAL }, 300000),
  ).toBe("");

  const top = { ...progress, rebirths: REBIRTH_TOTAL };
  expect(
    ultraRebirthBlocker({ ...top, history: earned(29999999, 170000) }, 300000),
  ).toMatch(/Earn 30,000,000 EP this cycle/);
  expect(
    ultraRebirthAvailable(
      { ...top, history: earned(29999999, 170000) },
      300000,
    ),
  ).toBe(false);
  expect(
    ultraRebirthAvailable(
      { ...top, history: earned(30000000, 170000) },
      300000,
    ),
  ).toBe(true);
  expect(
    ultraRebirthAvailable({ ...progress, rebirths: REBIRTH_TOTAL }, 300000),
  ).toBe(true);

  expect(
    ultraRebirthBlocker({ ...progress, rebirths: REBIRTH_TOTAL - 2 }, 300000),
  ).toMatch(/ladder first/);
});

test("every cycle starts with the EP its rungs and ultra-rebirths paid", () => {
  expect(REBIRTH_STARTER_EP).toBe(250000);
  expect(ULTRA_STARTER_EP).toBe(1000000);

  expect(cycleStarterEp(0, 0)).toBe(0);
  expect(cycleStarterEp(1, 0)).toBe(250000);
  expect(cycleStarterEp(REBIRTH_TOTAL, 0)).toBe(1500000);
  expect(cycleStarterEp(REBIRTH_TOTAL, 2)).toBe(3500000);
  let progress = {
    ...funded(),
    pets: [],
    skills: [],
    equippedSkills: [],
  };
  let banked = 0;
  for (let step = 0; step < REBIRTH_TOTAL; step++) {
    const overshoot = rebirthSurplus(
      cycleEarnedEp(progress),
      REBIRTH_STEPS[step].ep,
    );
    const next = applyProgress(progress, {
      type: "rebirth",
      expectedRebirths: step,
      at: 200000 + step,
      eventId: `g${step + 1}`,
    });

    expect(next.balance).toBe(
      cycleStarterEp(step + 1, 0) + overshoot.starterBonus,
    );
    expect(next.balance).toBeLessThanOrEqual(next.totalEarned);
    expect(next.history.at(-1).grant).toBe(
      cycleStarterEp(step + 1, 0) + overshoot.starterBonus,
    );
    expect(parseProgress(JSON.stringify(next)).balance).toBe(next.balance);
    banked += Math.round(overshoot.bankedBonus * 100);
    expect(next.surplusBanked).toBe(banked);

    progress = {
      ...next,
      discovered: ids,
      history: [...next.history, ...earned(35000000, 160000 + step)],
    };
  }

  expect(progress.skills.length).toBe(REBIRTH_TOTAL);
  const ultra = applyProgress(progress, {
    type: "ultra-rebirth",
    expectedUltraRebirths: 0,
    at: 300000,
    eventId: "u1",
  });
  expect(ultra.rebirths).toBe(0);
  expect(ultra.ultraRebirths).toBe(1);
  expect(ultra.skills).toEqual([]);
  expect(ultra.equippedSkills).toEqual([]);
  expect(ultra.owned).toEqual(auraIds);
  expect(ultra.equipped).toBe("prism");
  expect(ultra.balance).toBe(cycleStarterEp(0, 1) + 2500000);
  expect(ultra.balance).toBeLessThanOrEqual(ultra.totalEarned);
  expect(ultra.surplusBanked).toBe(banked + 2);
  expect(walletMultiplier(ultra, [])).toBeCloseTo(
    1.1 * (1 + (banked + 2) / 100),
    6,
  );
  expect(ultra.history.at(-1)).toMatchObject({
    type: "ultra-rebirth",
    count: 1,
    ladder: REBIRTH_TOTAL,
  });
  const reloaded = parseProgress(JSON.stringify(ultra));
  expect(reloaded.history.at(-1).grant).toBe(cycleStarterEp(0, 1) + 2500000);
  expect(reloaded.history.at(-1).ladder).toBe(REBIRTH_TOTAL);
  expect(reloaded.rebirths).toBe(0);

  expect(ultraRebirthBlocker(ultra, 300001)).toContain("rebirth ladder");
});

test("overshooting the gate pays a surplus: starting EP now, a banked dividend forever", () => {
  const example = rebirthSurplus(1000000, 100000);
  expect(example.surplus).toBe(900000);
  expect(example.starterBonus).toBe(450000);
  expect(example.bankedBonus).toBe(0);

  const big = rebirthSurplus(20000000, 100000);
  expect(big.starterBonus).toBe(9950000);
  expect(big.bankedBonus).toBe(0.09);

  expect(rebirthSurplus(100000000, 100000).bankedBonus).toBe(0.1);

  const none = { surplus: 0, starterBonus: 0, bankedBonus: 0 };
  expect(rebirthSurplus(100000, 100000)).toEqual(none);
  expect(rebirthSurplus(0, 100000)).toEqual(none);

  expect(surplusMultiplier(0)).toBe(1);
  expect(surplusMultiplier(17)).toBeCloseTo(1.17, 6);
  const reborn = applyProgress(state({ history: earned(21150000) }), action);
  expect(reborn.surplusBanked).toBe(9);
  expect(reborn.balance).toBe(REBIRTH_STARTER_EP + 9950000);
  expect(walletMultiplier(reborn, [])).toBeCloseTo(1.03 * 1.09, 6);

  expect(reborn.history.at(-1)).toMatchObject({
    type: "rebirth",
    cost: 1250000,
    grant: REBIRTH_STARTER_EP + 9950000,
  });
  expect(parseProgress(JSON.stringify(reborn))).toEqual(reborn);
  expect(SURPLUS_BANKED_EP_STEP).toBe(2000000);
});

test("old saves default to zero rebirths and ultra-rebirths, and optional bar snapshots cannot shorten a deadline", () => {
  const legacy = { ...emptyProgress() };
  delete legacy.rebirths;
  delete legacy.ultraRebirths;
  delete legacy.skills;
  delete legacy.equippedSkills;
  delete legacy.skillCharge;
  delete legacy.cooldownWindow;
  const parsed = parseProgress(JSON.stringify(legacy));
  expect(parsed.rebirths).toBe(0);
  expect(parsed.ultraRebirths).toBe(0);
  expect(parsed.surplusBanked).toBe(0);
  expect(parsed.skills).toEqual([]);
  expect(parsed.equippedSkills).toEqual([]);
  expect(parsed.skillCharge).toEqual({});

  for (const [field, cases] of [
    [
      "rebirths",
      [
        [-1, 0],
        [0.5, 0],
        ["1", 0],
        [Number.MAX_SAFE_INTEGER + 1, Number.MAX_SAFE_INTEGER],
      ],
    ],
    [
      "ultraRebirths",
      [
        [-1, 0],
        [0.5, 0],
        ["1", 0],
      ],
    ],
    [
      "surplusBanked",
      [
        [-1, 0],
        [0.5, 0],
        ["1", 0],
      ],
    ],
  ])
    for (const [stored, expected] of cases) {
      const { progress, repairs } = parseAndRepairProgress(
        JSON.stringify({ ...legacy, [field]: stored }),
      );
      expect(progress[field]).toBe(expected);
      expect(repairs.length).toBeGreaterThan(0);
    }
  expect(
    parseCooldownWindow({ startsAt: 45000, endsAt: 105000 }, 105000, null),
  ).toEqual({ startsAt: 45000, endsAt: 105000 });
  for (const window of [
    { startsAt: 0, endsAt: 105000 },
    { startsAt: -1, endsAt: 59999 },
    { startsAt: 45000, endsAt: 100000 },
    { startsAt: 60000, endsAt: 45000 },
  ])
    expect(parseCooldownWindow(window, 105000, null)).toBeNull();
  const p = parseProgress(
    JSON.stringify({
      ...legacy,
      cooldownUntil: 999999,
      cooldownWindow: { startsAt: 0, endsAt: 0 },
    }),
  );
  expect(p.cooldownUntil).toBe(999999);
  expect(p.cooldownWindow).toBeNull();
});

test("bar maths starts at zero after the reveal, reaches one only at readiness, and handles Flywheel", () => {
  const window = { startsAt: 45000, endsAt: 105000 };
  expect(cooldownFraction(window, 0)).toBe(0);
  expect(cooldownFraction(window, 45000)).toBe(0);
  expect(cooldownFraction(window, 75000)).toBe(0.5);
  expect(cooldownFraction(window, 105000)).toBe(1);
  expect(cooldownFraction(window, 200000)).toBe(1);
  expect(cooldownFraction({ startsAt: 15000, endsAt: 15000 }, 16000)).toBe(0);
  expect(cooldownFraction({ startsAt: 15000, endsAt: 30000 }, 22500)).toBe(0.5);
});

for (const [count, rebirths, ep, expected] of [
  [35, 0, 0, "hidden"],
  [48, 0, 0, "hidden"],
  [49, 0, 0, "disabled"],
  [60, 0, 1250000, "disabled"],
  [61, 0, 1250000, "ready"],
  [72, 1, 2800000, "disabled"],
  [73, 1, 2800000, "ready"],
])
  test(`rebirth at ${count} of 242 badges, ${ep} EP and ${rebirths} rebirths reads "${expected}" on its own page`, async ({
    page,
  }) => {
    await seedProgress(page, {
      discovered: ids.slice(0, count),
      rebirths,
      history: ep ? earned(ep) : [],
      cycleEarnedEP: ep,
    });

    await page.goto("/#rebirth");
    await waitForApp(page);
    const button = page.getByRole("button", { name: "Rebirth", exact: true });
    if (expected === "hidden") {
      await expect(button).toHaveCount(0);
      await expect(page.locator(".rebirth-page, .rebirth-ladder")).toHaveCount(
        0,
      );
      await expect(
        page.getByRole("heading", { name: "Rebirth", level: 1 }),
      ).toHaveCount(0);
      await expect(page).toHaveURL(/\/(roll)?$/);
      return;
    }
    if (expected === "ready") {
      await expect(button).toBeEnabled();
    } else {
      await expect(button).toBeDisabled();
    }
    await expect(
      page.getByRole("heading", { name: "Rebirth", level: 1 }),
    ).toBeVisible();
  });

test("rebirth confirms in its dialog, applies once, and restarts the run without touching the history", async ({
  page,
}) => {
  const initial = applyProgress(
    { ...state(), discovered: [] },
    {
      type: "complete",
      id: "historic",
      at: 1000,
      cooldownUntil: 0,
      result: evaluate(604827),
    },
  );
  initial.discovered = ids;

  initial.history = [...initial.history, ...earned(1500000, 2000)];
  initial.cycleEarnedEP = 1500000 + evaluate(604827).totalEP;

  const carry = rebirthSurplus(cycleEarnedEp(initial), 1250000).starterBonus;
  expect(carry).toBeGreaterThan(0);
  await seedProgress(page, initial);
  await mockRandom(page, [604827]);
  await page.goto("/#rebirth");
  await waitForApp(page);
  await page.getByRole("button", { name: "Rebirth", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Keep:");
  await expect(dialog).toContainText("EP");

  await expect(
    page.getByRole("button", { name: "Confirm rebirth", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Cancel" }).click();
  expect((await saved(page)).rebirths).toBe(0);
  await confirm(page);
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .evaluate((b) => {
      b.click();
      b.click();
    });
  await expect.poll(async () => (await saved(page)).rebirths).toBe(1);

  await expect(page.locator(".rebirth-ceremony")).toBeVisible();
  await expect(page.locator(".rebirth-ceremony-title")).toContainText(
    "REBIRTH 1",
  );
  await expect(page.locator(".rebirth-ceremony")).toBeHidden({
    timeout: 8000,
  });
  const after = await saved(page);

  expect(after.balance).toBe(REBIRTH_STARTER_EP + carry);
  expect(after.owned).toEqual(auraIds);
  expect(after.equipped).toBe("prism");
  expect(after.discovered).toEqual([]);

  expect(after.history.filter((e) => e.type === "roll")).toHaveLength(2);
  expect(after.history.filter((e) => e.type === "rebirth")).toHaveLength(1);
  await nav(page, "History");
  await expect(page.locator('[data-event-type="rebirth"]')).toContainText(
    "Rebirth 1",
  );
  await page.goto("/#rebirth");
  await waitForApp(page);
  await expect(
    page.getByRole("button", { name: "Rebirth", exact: true }),
  ).toBeDisabled();
  await nav(page, "Badges");
  await expect(page.locator(".badge-card")).toHaveCount(0);
  await page.unrouteAll({ behavior: "wait" });
  await mockRandom(page, [604827]);
  await page.reload();
  await waitForApp(page);
  expect((await saved(page)).rebirths).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "RNGdle Infinite home" }).click();
  await page.locator(".generate").click();

  await expect
    .poll(async () => (await saved(page)).balance)
    .toBe(
      REBIRTH_STARTER_EP + carry + Math.round(evaluate(604827).totalEP * 1.03),
    );
  expect((await saved(page)).discovered).toHaveLength(
    evaluate(604827).badges.length,
  );
});

test("a failed rebirth save leaves all progress intact and allows retry", async ({
  page,
}) => {
  await seedProgress(page, funded());
  await page.goto("/#rebirth");
  await waitForApp(page);
  await expect
    .poll(async () => (await saved(page)).offline?.lastSeenAt)
    .toBeTruthy();
  const before = await settledSave(page);
  await page.evaluate((k) => {
    const write = Storage.prototype.setItem;
    window.failRebirth = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === k && window.failRebirth && JSON.parse(value).rebirths > 0)
        throw new DOMException("Full", "QuotaExceededError");
      return write.call(this, key, value);
    };
  }, PROGRESS_KEY);
  await confirm(page);
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Your progress was not reset.",
  );
  expect(await saved(page)).toEqual(before);
  await page.evaluate(() => {
    window.failRebirth = false;
  });
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .click();
  await expect.poll(async () => (await saved(page)).rebirths).toBe(1);
});

test("simultaneous rebirths are applied once and reset the other tab without deleting the profile", async ({
  page,
  context,
}) => {
  await seedProgress(page, funded());
  await page.goto("/#rebirth");
  await waitForApp(page);
  const other = await context.newPage();
  await other.goto("/#rebirth");
  await waitForApp(other);
  await confirm(page);
  await confirm(other);
  await Promise.all([
    page
      .getByRole("button", { name: "Confirm rebirth", exact: true })
      .evaluate((b) => b.click()),
    other
      .getByRole("button", { name: "Confirm rebirth", exact: true })
      .evaluate((b) => b.click()),
  ]);
  await expect.poll(async () => (await saved(page)).rebirths).toBe(1);
  await expect(other.getByRole("dialog")).not.toBeVisible();
  expect((await saved(page)).profile).toEqual(testProfile);
  expect(
    (await saved(page)).history.filter((e) => e.type === "rebirth"),
  ).toHaveLength(1);
  await other.close();
});

test("a tab missing the rebirth storage event cannot spend or restore old-cycle progress", async ({
  page,
  context,
}) => {
  await seedProgress(page, funded());
  await page.goto("/#rebirth");
  await waitForApp(page);
  const other = await context.newPage();
  await other.addInitScript(() =>
    window.addEventListener(
      "storage",
      (e) => e.stopImmediatePropagation(),
      true,
    ),
  );

  await other.goto("/shop/auras/celestial");
  await waitForApp(other);
  await other
    .getByRole("button", { name: "Use original appearance", exact: true })
    .click();
  await expect.poll(async () => (await saved(page)).equipped).toBe("none");
  await confirm(page);
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .click();
  await expect.poll(async () => (await saved(page)).rebirths).toBe(1);
  await other
    .locator(
      '[data-product="starfall"] button:not(.shop-tag):not(.shop-look-eye)',
    )
    .click();
  await expect(other.locator(".toast", { hasText: "changed" })).toContainText(
    "changed",
  );

  const after = await saved(page);
  expect(after.owned).toEqual(auraIds);
  expect(after.balance).toBe(REBIRTH_STARTER_EP + 16875000);
  expect(after.surplusBanked).toBe(10);
  expect(after.rebirths).toBe(1);
  await other.close();
});

test("rebirth waits for cooldown and remains usable on mobile without motion", async ({
  page,
}) => {
  const startAt = Date.now() + 1000;
  await pauseClockAt(page, new Date(startAt));
  await seedProgress(page, {
    ...funded(),
    cooldownUntil: startAt + 10000,
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#rebirth");
  await waitForApp(page);

  const rebirthButton = page
    .getByRole("region", { name: "Rebirth", exact: true })
    .getByRole("button", { name: "Rebirth", exact: true });
  await expect(rebirthButton).toBeDisabled();
  await page.clock.fastForward(11000);
  await expect(rebirthButton).toBeEnabled();
  await confirm(page);

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect((await saved(page)).rebirths).toBe(0);
});

test("the moving bar uses the cooldown only, is smooth between seconds, survives reload and mid-cooldown upgrades", async ({
  page,
}) => {
  await start(page, { balance: 1000000, totalEarned: 1000000 });
  const pending = (await saved(page)).pendingRoll;
  await page.clock.fastForward(45100);
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "true",
  );

  expect(await scale(page)).toBeLessThan(0.05);
  await page.clock.fastForward(29800);
  await page.clock.runFor(100);
  expect(await scale(page)).toBeCloseTo(0.5, 1);
  const fraction = await scale(page);
  await page.clock.runFor(300);
  expect(await scale(page)).toBeGreaterThan(fraction);

  await nav(page, "Shop");
  await waitForApp(page);
  await page.getByRole("link", { name: "Pace", exact: true }).click();
  await waitForApp(page);
  await page
    .locator(
      '[data-product="clockwork-1"] button:not(.shop-tag):not(.shop-look-eye)',
    )
    .click();
  await page
    .getByRole("button", { name: "Confirm purchase", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect((await saved(page)).cooldownWindow).toEqual({
    startsAt: pending.startedAt + 45000,
    endsAt: pending.startedAt + 105000,
  });
  await page.unrouteAll({ behavior: "wait" });
  await page.reload();
  await waitForApp(page);
  await page
    .getByRole("button", { name: "Back to rolling", exact: true })
    .click();
  await page.clock.runFor(300);
  expect(await scale(page)).toBeCloseTo(0.5, 1);
  await expect(page.locator(".generate")).toBeDisabled();
  await page.clock.fastForward(30000);
  await expect(page.locator(".generate")).toBeEnabled();
});

test("reduced motion does not advance the bar before reveal time, and Flywheel has no fake cooldown bar", async ({
  page,
}) => {
  await start(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "true",
  );
  expect(await scale(page)).toBe(0);
  await page.clock.fastForward(44000);
  expect(await scale(page)).toBe(0);
  await page.clock.fastForward(31000);
  expect(await scale(page)).toBeCloseTo(0.5, 1);
  await expect(page.locator(".generate")).toBeDisabled();
});

test("a committed zero-cooldown Flywheel reveal never shows a moving cooldown bar", async ({
  page,
}) => {
  await start(page, { owned: ["flywheel"], flywheelCharge: 4 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "true",
  );
  await expect(page.locator(".cooldown-fill")).toHaveCount(0);
  await expect(page.locator(".generate")).toBeDisabled();
  await page.clock.fastForward(45100);
  await expect(page.locator(".generate")).toBeEnabled();
});

test("a new cycle buys the shop upgrade again and is credited at the catalogue price", () => {
  const first = applyProgress(
    { ...emptyProgress(), balance: 100000, totalEarned: 100000 },
    { type: "buy", id: "quickwind-1", at: 1000 },
  );
  const reborn = applyProgress(
    {
      ...first,
      discovered: ids,
      balance: 100000,
      history: [...first.history, ...earned(1250000)],
    },
    action,
  );

  expect(reborn.owned).toEqual([]);
  expect(reborn.balance).toBe(REBIRTH_STARTER_EP);
  expect(reborn.totalEarned).toBe(100000 + REBIRTH_STARTER_EP);
  expect(reborn.history.map((e) => e.type)).toEqual([
    "purchase",
    "roll",
    "rebirth",
  ]);

  const second = applyProgress(
    { ...reborn, balance: 5000000, totalEarned: 5000000 },
    { type: "buy", id: "quickwind-1", at: 300000 },
  );
  expect(second.owned).toEqual(["quickwind-1"]);
  const purchases = parseProgress(JSON.stringify(second)).history.filter(
    (e) => e.type === "purchase",
  );
  expect(purchases).toHaveLength(2);
  expect(purchases.at(-1)).toMatchObject({
    productId: "quickwind-1",
    ep: shopProducts.find((p) => p.id === "quickwind-1").price,
  });
});

test("a rebirth hands the companions back and their signature skills go with them", () => {
  const signature = skillForPet("pebble").id;
  const next = applyProgress(
    {
      ...state(),
      pets: ["pebble"],
      activePet: "pebble",
      equippedSkills: [signature],
      history: earned(1250000),
    },
    action,
  );
  expect(next.pets).toEqual([]);
  expect(next.activePet).toBe("none");

  expect(next.skills).toEqual(["reborn-drive"]);
  expect(next.equippedSkills).toEqual(["reborn-drive"]);
  expect(parseProgress(JSON.stringify(next)).activePet).toBe("none");
});

test("registered rebirth fails closed without Web Locks", async ({ page }) => {
  await seedProgress(page, { ...funded(), owned: [] });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "locks", { value: undefined }),
  );
  await page.goto("/#rebirth");
  await waitForApp(page);
  await confirm(page);
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Update it or try another browser.",
  );
  expect((await saved(page)).rebirths).toBe(0);
  expect((await saved(page)).discovered).toHaveLength(242);
});

test("guest rebirth refuses a failed guard write instead of partially resetting memory", async ({
  page,
}) => {
  await seedProgress(page, { ...funded(), profile: null, owned: [] });
  await page.goto("/#rebirth");
  await waitForApp(page);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.failGuard = true;
    Storage.prototype.setItem = function (k, v) {
      if (this === sessionStorage && window.failGuard)
        throw new DOMException("Full", "QuotaExceededError");
      return write.call(this, k, v);
    };
  });
  await confirm(page);
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Your progress was not reset.",
  );

  await expect(
    page.locator(".rebirth-ladder li.is-current .rebirth-rung-name"),
  ).toHaveText("#1");
  await page.evaluate(() => {
    window.failGuard = false;
  });
  await page
    .getByRole("button", { name: "Confirm rebirth", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator(".roll-progress-links")).toContainText(
    "0 / 242 badges",
  );
  await expect(page.locator(".roll-progress-links")).toContainText("1 rebirth");
});

test("a prestige runs the ceremony and wears its profile title, and nothing else", async ({
  page,
}) => {
  await seedProgress(page, { ...funded(), rebirths: REBIRTH_TOTAL });
  await page.goto("/#rebirth");
  await waitForApp(page);
  const ultra = page.getByRole("button", {
    name: "Prestige",
    exact: true,
  });
  await expect(ultra).toBeEnabled();
  await ultra.click();
  await page.getByRole("button", { name: "Confirm prestige" }).click();

  await expect(page.locator(".ultra-ceremony")).toBeVisible();
  await expect(page.locator(".ultra-ceremony-title")).toContainText(
    "PRESTIGE 1",
  );
  await expect.poll(async () => (await saved(page)).ultraRebirths).toBe(1);

  await page.goto("/#rebirth");
  await waitForApp(page);
  await expect(page.locator(".rebirth-legacy")).toContainText(
    "Your prestige legacy",
  );
  await expect(page.locator(".rebirth-legacy")).toContainText("Prestige title");

  await expect(page.locator(".rebirth-dev-note")).toHaveCount(0);
  await page.goto("/");
  await waitForApp(page);
  await expect(page.locator(".roll-experience")).not.toHaveAttribute(
    "data-prestige",
    "true",
  );
  await expect(page.locator(".ultra-mark")).toHaveCount(0);

  await page.getByRole("button", { name: /profile/i }).click();
  await expect(page.locator(".profile-prestige")).toContainText("Prestige");
});

test("the rebirth page animates its gauge and ladder, and reduced motion leaves every one of them still", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: testProfile,
    discovered: ids.slice(0, 85),
    cycleEarnedEP: 5_500_000,
    history: earned(5_500_000),
    rebirths: 2,
    skills: ["reborn-drive"],
    owned: ["reborn-drive"],
  });
  await page.goto("/#rebirth");
  await waitForApp(page);
  await expect(page.locator(".rebirth-gauge")).toBeVisible();
  const moving = await page.evaluate(() => ({
    hero: getComputedStyle(document.querySelector(".rebirth-hero"))
      .animationName,
    gauge: getComputedStyle(document.querySelector(".rebirth-gauge"))
      .animationName,
    sheen: getComputedStyle(
      document.querySelector(".rebirth-gauge"),
      "::before",
    ).animationName,
    mark: getComputedStyle(
      document.querySelector(
        ".rebirth-ladder li.is-current .rebirth-rung-mark",
      ),
    ).animationName,
  }));
  expect(moving).toEqual({
    hero: "rebirth-rise",
    gauge: "rebirth-gauge",
    sheen: "rebirth-gauge-sheen",
    mark: "rung-mark",
  });

  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator(".rebirth-gauge")).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await waitForApp(page);
  const still = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        ".rebirth-hero, .rebirth-gauge, .rebirth-block, .rebirth-ladder li, .rebirth-ladder li.is-current .rebirth-rung-mark",
      ),
    ].map((el) => getComputedStyle(el).animationName),
  );
  expect(still.length).toBeGreaterThan(4);
  expect(still.every((name) => name === "none")).toBe(true);
  await expect(page.locator(".rebirth-gauge")).toBeVisible();

  await page.getByRole("button", { name: "Rebirth", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Keep:");
  expect(
    await dialog.evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});
