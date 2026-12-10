import { test, expect } from "@playwright/test";
import {
  CHESTS,
  CHEST_AURA_SOFT_MULT,
  CHEST_PET_POOLS,
  CHEST_PITY_THRESHOLDS,
  CHEST_UPGRADE_CLICKS,
  SEASONAL_CHESTS,
  SEASONAL_CHEST_UPGRADE_CHANCES,
  advanceChestPity,
  bankedChestCount,
  buildChestDraw,
  buildChestUpgrade,
  emptyChestPity,
  expectedChestValue,
  parseChestStats,
  parsePendingChestUpgrade,
  rollChestDropTable,
  seasonalUpgradeDistribution,
} from "../src/chests.js";
import { PETS } from "../src/pets.js";
import { SEASON_3_PASS_REWARDS } from "../src/battle-pass.js";
import {
  applyProgress,
  emptyProgress,
  parseProgress,
} from "../src/progress.js";
import {
  EVENT_BADGE_CATALOG,
  stripEventBioTags,
  verifiedEventBadgeIds,
  visibleNameEventBadges,
} from "../src/event-badges.js";
import {
  applySkillDropToGroups,
  renameSkillGroup,
  ungroupSkillGroup,
} from "../src/settings.js";
import {
  decodeShareCard,
  encodeShareCard,
  shareCardData,
} from "../src/profile-card.js";
import {
  buildDiscordEmbedPayload,
  createDiscordEndpoint,
  isValidDiscordWebhookUrl,
} from "../src/discord-api.js";
import {
  fetchDiscordWebhookStatus,
  resetDiscordWebhookStatusCache,
  shareRollToDiscord,
} from "../src/discord-webhook.js";
import { seedProgress } from "./helpers/progress.js";
import { waitForApp } from "./helpers/app.js";

const testProfile = {
  id: "p-fu6",
  username: "Tester",
  createdAt: Date.UTC(2027, 0, 5),
  description: "",
};

const fixedCrypto = (byteVal) => ({
  getRandomValues(arr) {
    arr.fill(byteVal);
    return arr;
  },
});

test("online roll chest drops are lowered to 0.65% total in active season and EV curves decrease smoothly", () => {
  const shopOnly = rollChestDropTable({
    seasonId: "season-3",
    passActive: false,
  });
  const combined = rollChestDropTable({
    seasonId: "season-3",
    passActive: true,
  });
  const sum = (rows) => rows.reduce((acc, r) => acc + r.chance, 0);
  expect(sum(shopOnly)).toBeCloseTo(0.0045, 6);
  expect(sum(combined)).toBeCloseTo(0.0065, 6);

  const shopRatios = CHESTS.map((c) => expectedChestValue(c).ratio);
  for (let i = 1; i < shopRatios.length; i += 1) {
    expect(shopRatios[i]).toBeLessThanOrEqual(shopRatios[i - 1]);
  }
  const s3Ratios = SEASONAL_CHESTS.map((c) => expectedChestValue(c).ratio);
  for (let i = 1; i < s3Ratios.length; i += 1) {
    expect(s3Ratios[i]).toBeLessThanOrEqual(s3Ratios[i - 1] + 0.002);
  }

  expect(CHEST_AURA_SOFT_MULT).toBe(1.65);
  expect(SEASONAL_CHEST_UPGRADE_CHANCES).toEqual({
    commonToRare: 0.24,
    rareToEpic: 0.22,
  });

  const pooledPets = new Set(Object.values(CHEST_PET_POOLS).flat());
  expect(pooledPets.size).toBe(PETS.length);
  const epicPetDraw = buildChestDraw(
    "chest-epic",
    { number: 910000, tier: "epic" },
    {
      pity: {
        shop: { special: 0, aura: CHEST_PITY_THRESHOLDS.shop.aura - 1 },
        seasonal: { special: 0, aura: 0 },
      },
      cryptoProvider: fixedCrypto(0),
    },
  );
  if (epicPetDraw.reward.kind === "pet") {
    expect(CHEST_PET_POOLS.epic).toContain(epicPetDraw.reward.petId);
  }
});

test("chest pity persists cleanly and guarantees non-EP / aura rewards at threshold", () => {
  const legacy = parseChestStats({
    opened: 3,
    spent: 500000,
    byTier: { common: 3 },
    banked: {},
  });
  expect(legacy.repaired).toBe(false);
  expect(legacy.chests.pity).toEqual(emptyChestPity());

  let pity = emptyChestPity();
  for (let i = 0; i < CHEST_PITY_THRESHOLDS.shop.special - 1; i += 1) {
    pity = advanceChestPity(pity, "chest-common", "ep");
  }
  const specialDraw = buildChestDraw(
    "chest-common",
    { number: 123456, tier: "common" },
    { pity, cryptoProvider: fixedCrypto(0) },
  );
  expect(specialDraw.pityTriggered).toBe("special");
  expect(specialDraw.reward.kind).not.toBe("ep");

  const atAura = {
    shop: { special: 0, aura: CHEST_PITY_THRESHOLDS.shop.aura - 1 },
    seasonal: { special: 0, aura: 0 },
  };
  const auraDraw = buildChestDraw(
    "chest-rare",
    { number: 760000, tier: "rare" },
    { pity: atAura, cryptoProvider: fixedCrypto(0) },
  );
  expect(auraDraw.pityTriggered).toBe("aura");
  expect(["aura", "shop-aura", "pet"]).toContain(auraDraw.reward.kind);
  const reset = advanceChestPity(atAura, "chest-rare", auraDraw.reward.kind);
  expect(reset.shop.aura).toBe(0);
});

test("Season 3 pass chest stops are unified and 4-click upgrade changes only chest rarity", () => {
  const chestStops = [];
  for (const row of SEASON_3_PASS_REWARDS) {
    if (row.free?.kind === "chest") chestStops.push(row.free);
    if (row.premium?.kind === "chest") chestStops.push(row.premium);
  }
  expect(chestStops.length).toBe(10);
  for (const stop of chestStops) {
    expect(["chest-s3-common", "chest-s3-upgradable"]).toContain(stop.chestId);
    expect(stop.upgradable).toBe(true);
  }

  const dist = seasonalUpgradeDistribution();
  expect(dist.common + dist.rare + dist.epic).toBeCloseTo(1, 6);
  expect(dist.common).toBeGreaterThan(0.3);
  expect(dist.common).toBeLessThan(0.4);
  expect(dist.epic).toBeGreaterThan(0.2);

  const upgrade = buildChestUpgrade("season-3", {
    level: 6,
    track: "free",
    startedAt: Date.UTC(2027, 0, 10),
    cryptoProvider: fixedCrypto(0),
  });
  expect(upgrade.steps.length).toBe(CHEST_UPGRADE_CLICKS);
  expect(upgrade.finalTier).toBe("epic");
  expect(upgrade.finalChestId).toBe("chest-s3-epic");

  const at = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    battlePass: {
      seasonId: "season-3",
      xp: 30 * 500,
      premium: true,
      claimed: [],
      overflow: 0,
      boosts: { banked: {}, active: [], lastBoughtAt: 0 },
      missions: {
        day: "",
        daily: [],
        rerolled: [],
        week: "",
        weekly: [],
        claimed: [],
      },
    },
  };
  state = applyProgress(state, {
    type: "claim-pass-reward",
    level: 6,
    track: "free",
    at,
    upgrade,
  });
  expect(state.pendingChestUpgrade?.clicks).toBe(0);
  expect(bankedChestCount(state.chests, "chest-s3-epic")).toBe(0);

  expect(() =>
    applyProgress(state, { type: "chest-upgrade-complete", at }),
  ).toThrow();

  for (let i = 0; i < CHEST_UPGRADE_CLICKS; i += 1) {
    state = applyProgress(state, { type: "chest-upgrade-tap" });
  }
  const reparsed = parseProgress(JSON.stringify(state));
  expect(reparsed.pendingChestUpgrade?.clicks).toBe(CHEST_UPGRADE_CLICKS);
  expect(
    parsePendingChestUpgrade({
      ...upgrade,
      steps: ["epic", "common", "rare", "epic"],
    }).repaired,
  ).toBe(true);

  state = applyProgress(state, {
    type: "chest-upgrade-complete",
    at: at + 5000,
  });
  expect(state.pendingChestUpgrade).toBeNull();
  expect(bankedChestCount(state.chests, "chest-s3-epic")).toBe(1);
});

test("history-prune offline & logs keep bookmarks and archive removed totals", () => {
  const baseAt = Date.UTC(2027, 0, 10, 12);
  let state = {
    ...emptyProgress(),
    profile: testProfile,
    bookmarks: ["r-off-keep"],
    history: [
      {
        id: "r-off-keep",
        type: "roll",
        offline: true,
        at: baseAt,
        number: 999999,
        tier: "godly",
        ep: 500000,
        badges: [],
      },
      {
        id: "r-off-drop",
        type: "roll",
        offline: true,
        at: baseAt + 1000,
        number: 120000,
        tier: "common",
        ep: 1500,
        badges: [],
      },
      {
        id: "r-on",
        type: "roll",
        at: baseAt + 2000,
        number: 500000,
        tier: "rare",
        ep: 12000,
        badges: [],
      },
      {
        id: "t-1",
        type: "task",
        at: baseAt + 3000,
        taskId: "d1",
        cadence: "daily",
        name: "Roll 10",
        ep: 5000,
      },
      {
        id: "p-1",
        type: "purchase",
        at: baseAt + 4000,
        productId: "starfall",
        name: "Starfall",
        ep: 40000,
      },
    ],
  };

  state = applyProgress(state, { type: "history-prune", mode: "offline" });
  expect(state.history.map((e) => e.id)).toEqual([
    "r-off-keep",
    "r-on",
    "t-1",
    "p-1",
  ]);
  expect(state.removedTotals.length).toBeGreaterThan(0);

  state = applyProgress(state, { type: "history-prune", mode: "logs" });
  expect(state.history.map((e) => e.id)).toEqual(["r-off-keep", "r-on"]);
});

test("historical event badges exclude Battle Pass seasons and Black Friday, verify participation, and round-trip in profile share cards", () => {
  expect(EVENT_BADGE_CATALOG.map((b) => b.id)).toEqual([
    "RNGween2026",
    "RNGmas2026",
  ]);
  let state = {
    ...emptyProgress(),
    profile: { ...testProfile },
    events: { "rngween-2026": { at: Date.UTC(2026, 9, 25) } },
    owned: ["blackout-2026", "pass-firstlight", "pass-zero-mark"],
    battlePass: {
      seasonId: "season-3",
      xp: 5000,
      premium: true,
      claimed: ["free:1"],
      overflow: 0,
      boosts: { banked: {}, active: [], lastBoughtAt: 0 },
      missions: {
        day: "",
        daily: [],
        rerolled: [],
        week: "",
        weekly: [],
        claimed: [],
      },
    },
  };
  const verified = verifiedEventBadgeIds(state);
  expect(verified).toEqual(["RNGween2026"]);
  expect(verified).not.toContain("BlackFriday2026");
  expect(verified).not.toContain("RNGmas2026");
  expect(verified).not.toContain("Season1");
  expect(verified).not.toContain("Season3");

  expect(
    stripEventBioTags(
      "Hello @event:[RNGween2026,Season1,Season3,RNGmas2026] world",
    ),
  ).toBe("Hello world");

  state = applyProgress(state, {
    type: "profile-event-badges",
    badges: ["RNGween2026", "RNGmas2026", "BlackFriday2026"],
  });
  expect(state.profile.eventBadges).toEqual(["RNGween2026"]);
  expect(
    visibleNameEventBadges(
      ["RNGween2026", "RNGmas2026", "BlackFriday2026"],
      verified,
    ).map((b) => b.id),
  ).toEqual(["RNGween2026"]);

  state = applyProgress(state, {
    type: "profile-discord",
    handle: "@Jaime.RNG",
    showBadge: true,
  });
  expect(state.profile.discordHandle).toBe("jaime.rng");
  expect(state.profile.showDiscordBadge).toBe(true);

  const card = shareCardData(state, new Date(Date.UTC(2027, 0, 10)));
  const decoded = decodeShareCard(encodeShareCard(card));
  expect(decoded.events).toEqual(["RNGween2026"]);
  expect(decoded.eventBadges).toEqual(["RNGween2026"]);
  expect(decoded.discordHandle).toBe("jaime.rng");
});

test("discord worker endpoint validates webhook URL, auth, mentions and rate limits", async () => {
  const validUrl =
    "https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ012345";
  expect(isValidDiscordWebhookUrl(validUrl)).toBe(true);
  expect(
    isValidDiscordWebhookUrl("https://evil.example/api/webhooks/1/2"),
  ).toBe(false);

  const embed = buildDiscordEmbedPayload({
    username: "@everyone `hack`",
    discordHandle: "jaime.rng",
    number: 999420,
    tier: "godly",
    totalEP: 1250000,
    badgeCount: 4,
    note: "Huge hit @here!",
  });
  expect(embed.allowed_mentions).toEqual({ parse: [] });
  expect(embed.embeds[0].title).not.toContain("@");
  expect(embed.embeds[0].description).not.toContain("@");

  let now = 1_800_000_000_000;
  let sent = 0;
  const handler = createDiscordEndpoint({
    clock: () => now,
    verifyToken: async (token) => {
      if (token !== "good-token") throw new Error("bad");
      return { uid: "u-1" };
    },
    fetcher: async () => {
      sent += 1;
      return new Response(null, { status: 204 });
    },
  });

  const env = {
    FIREBASE_PROJECT_ID: "rngdle-infinite-jg",
    DISCORD_WEBHOOK_URL: validUrl,
  };

  const st = await handler(
    new Request("https://rngdle.test/api/discord/status"),
    env,
  );
  expect(st.status).toBe(200);
  expect(await st.json()).toEqual({ ok: true, configured: true });

  const unauth = await handler(
    new Request("https://rngdle.test/api/discord/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Jaime",
        number: 777,
        tier: "rare",
        totalEP: 5000,
      }),
    }),
    env,
  );
  expect(unauth.status).toBe(401);

  const ok = await handler(
    new Request("https://rngdle.test/api/discord/share", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer good-token",
        Origin: "https://rngdle.test",
      },
      body: JSON.stringify({
        username: "Jaime",
        number: 777777,
        tier: "mythic",
        totalEP: 90000,
      }),
    }),
    env,
  );
  expect(ok.status).toBe(200);
  expect(sent).toBe(1);

  const limited = await handler(
    new Request("https://rngdle.test/api/discord/share", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer good-token",
        Origin: "https://rngdle.test",
      },
      body: JSON.stringify({
        username: "Jaime",
        number: 777777,
        tier: "mythic",
        totalEP: 90000,
      }),
    }),
    env,
  );
  expect(limited.status).toBe(429);
  expect(limited.headers.get("Retry-After")).toBe("30");

  now += 31_000;
  const afterWait = await handler(
    new Request("https://rngdle.test/api/discord/share", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer good-token",
      },
      body: JSON.stringify({
        username: "Jaime",
        number: 1000000,
        tier: "godly",
        totalEP: 500000,
      }),
    }),
    env,
  );
  expect(afterWait.status).toBe(200);
  expect(sent).toBe(2);

  resetDiscordWebhookStatusCache();
  const originalFetch = globalThis.fetch;
  let clientFetches = 0;
  globalThis.fetch = async (url, init) => {
    clientFetches += 1;
    if (init?.method === "POST") {
      throw new Error("POST /api/discord/share must not run when unconfigured");
    }
    return new Response(JSON.stringify({ ok: true, configured: false }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
  try {
    const st1 = await fetchDiscordWebhookStatus();
    const st2 = await fetchDiscordWebhookStatus();
    expect(st1).toEqual({ configured: false });
    expect(st2).toEqual({ configured: false });
    expect(clientFetches).toBe(1);

    const shareRes = await shareRollToDiscord({
      idToken: "good-token",
      username: "Jaime",
      number: 888888,
      tier: "mythic",
      totalEP: 200000,
    });
    expect(shareRes.ok).toBe(false);
    expect(shareRes.mode).toBe("copied");
    expect(shareRes.reason).toBe("unconfigured");
    expect(shareRes.text).toContain("888,888");
    expect(clientFetches).toBe(1);
    const silentRes = await shareRollToDiscord({
      idToken: "good-token",
      username: "Jaime",
      number: 888888,
      tier: "mythic",
      totalEP: 200000,
      allowClipboardFallback: false,
    });
    expect(silentRes.ok).toBe(false);
    expect(silentRes.mode).toBe("skipped");
    expect(silentRes.reason).toBe("unconfigured");
  } finally {
    globalThis.fetch = originalFetch;
    resetDiscordWebhookStatusCache();
  }
});

test("custom skill rack groups support drag-grouping, renaming, and ungrouping", () => {
  let groups = applySkillDropToGroups([], "trail", {
    kind: "skill",
    skillId: "surge",
  });
  expect(groups).toHaveLength(1);
  expect(groups[0].skills).toEqual(["surge", "trail"]);
  expect(groups[0].name).toBe("Group 1");

  groups = applySkillDropToGroups(groups, "twice", {
    kind: "group",
    groupId: groups[0].id,
  });
  expect(groups[0].skills).toEqual(["surge", "trail", "twice"]);

  groups = renameSkillGroup(groups, groups[0].id, "Wallet & Draws");
  expect(groups[0].name).toBe("Wallet & Draws");

  groups = applySkillDropToGroups(groups, "trail", { kind: "ungroup" });
  expect(groups[0].skills).toEqual(["surge", "twice"]);

  groups = ungroupSkillGroup(groups, groups[0].id);
  expect(groups).toEqual([]);
});

test("follow-up 9 UI contracts: Cloud-gated Discord, hidden pity, pass-theme surfaces, and compact 4-dot chest upgrade", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: {
      ...testProfile,
      description: "Collector @event:[RNGween2026]",
      eventBadges: ["RNGween2026"],
      discordHandle: "legacy_handle",
      showDiscordBadge: true,
    },
    events: { "rngween-2026": { at: Date.UTC(2026, 9, 25) } },
    balance: 1_000_000,
    totalEarned: 1_000_000,
    chests: {
      opened: 5,
      spent: 500_000,
      byTier: { common: 5, rare: 0, epic: 0, mythic: 0, godly: 0 },
      banked: { "chest-s3-upgradable": 1 },
      pity: {
        shop: { special: 5, aura: 18 },
        seasonal: { special: 4, aura: 12 },
      },
    },
  });

  await page.goto("/profile");
  await waitForApp(page);
  await expect(page.getByTestId("discord-cloud-gate")).toBeVisible();
  await expect(page.locator("#profile-discord-handle")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("@event:[");
  await expect(
    page.locator('[data-event-badge="RNGween2026"] svg.event-badge-crest'),
  ).toBeVisible();

  await page.goto("/pass");
  await waitForApp(page);
  await expect(page.locator(".pass-overflow-actions")).toHaveCount(0);

  await page.goto("/shop/chests");
  await waitForApp(page);
  await expect(page.locator("body")).not.toContainText(/pity/i);

  await page.goto("/shop/chests/odds");
  await waitForApp(page);
  await expect(page.locator("body")).not.toContainText(/pity/i);

  await page.goto("/about");
  await waitForApp(page);
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.dataset.passTheme = "season-3-pass";
  });
  const aboutWrapperBg = await page
    .locator(".about")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(aboutWrapperBg).toBe("rgba(0, 0, 0, 0)");

  await page.goto("/shop/chests");
  await waitForApp(page);
  await page.getByRole("button", { name: /Upgrade & open/i }).click();
  await expect(page.getByTestId("chest-upgrade")).toBeVisible();
  await expect(page.locator(".chest-upgrade-ladder")).toHaveCount(0);
  await expect(page.locator(".chest-upgrade-seal-slot")).toHaveCount(0);
  await expect(page.getByTestId("chest-upgrade-dot")).toHaveCount(4);
});

test("skill rack supports drag-and-drop custom grouping, inline renaming, and ungrouping in the UI", async ({
  page,
}) => {
  await seedProgress(page, {
    profile: testProfile,
    owned: ["skill-bay-1", "surge", "trail", "twice"],
    skills: ["surge", "trail", "twice"],
    equippedSkills: ["surge", "trail", "twice"],
    balance: 50_000,
    totalEarned: 50_000,
  });

  await page.goto("/");
  await waitForApp(page);

  const surgeSlot = page.locator('[data-skill="surge"]');
  const trailSlot = page.locator('[data-skill="trail"]');
  await expect(surgeSlot).toBeVisible();
  await expect(trailSlot).toBeVisible();

  await trailSlot.dragTo(surgeSlot);

  const customStack = page.locator(".skill-stack.is-custom-group");
  await expect(customStack).toHaveCount(1);
  await customStack.locator(".skill-stack-bubble").click();
  await expect(customStack.locator(".skill-group-title")).toHaveText("Group 1");

  await customStack.getByRole("button", { name: "Rename Group 1" }).click();
  await customStack
    .getByRole("textbox", { name: "Group name" })
    .fill("Core Combo");
  await customStack.getByRole("button", { name: "Save" }).click();
  await expect(customStack.locator(".skill-group-title")).toHaveText(
    "Core Combo",
  );

  await page.reload();
  await waitForApp(page);
  const reloadedStack = page.locator(".skill-stack.is-custom-group");
  await expect(reloadedStack).toHaveCount(1);
  await reloadedStack.locator(".skill-stack-bubble").click();
  await expect(reloadedStack.locator(".skill-group-title")).toHaveText(
    "Core Combo",
  );

  await reloadedStack
    .getByRole("button", { name: "Ungroup Core Combo" })
    .click();
  await expect(page.locator(".skill-stack.is-custom-group")).toHaveCount(0);
  await expect(page.locator('[data-skill="surge"]')).toBeVisible();
  await expect(page.locator('[data-skill="trail"]')).toBeVisible();
});
