import { mockOperationalStatus } from "../tests/helpers/status.js";

import fs from "node:fs/promises";
import { chromium } from "@playwright/test";
import { emptyProgress, PROGRESS_KEY } from "../src/progress.js";
import { LOCAL_PLAY_KEY } from "../src/local-play.js";
import { AUTO_ROLL_KEY } from "../src/auto-roll.js";
import { SAVE_HISTORY_KEY, SAVE_VAULT_KEY } from "../src/save-vault.js";
import { allBadgeMetadata } from "../src/infinite-badges.js";
import { PETS } from "../src/pets.js";

const BASE = process.env.SCREENSHOT_BASE ?? "http://127.0.0.1:5174";
const OUT = new URL("../media/", import.meta.url);
const ids = allBadgeMetadata.map((badge) => badge.id);
const owned = [
  "quickwind-1",
  "quickwind-2",
  "clockwork-1",
  "clockwork-2",
  "flywheel",
  "starfall",
  "aurora",
  "auto-roll",
  "offline-roller",
  "offline-clock-1",
  "surge",
  "trail",
  "twice",
  "bedrock",
  "skill-bay-1",
];

function seededSave(logo) {
  const at = Date.UTC(2026, 10, 3, 18, 30, 0);
  const history = [];
  const numbers = [812044, 40219, 999999, 1337, 656565, 480123, 771912, 200001];
  numbers.forEach((number, index) => {
    const ep = [12400, 620, 512000, 40, 88000, 260, 4300, 31000][index];
    const tier = [
      "rare",
      "common",
      "godly",
      "trash",
      "anomaly",
      "trash",
      "uncommon",
      "epic",
    ][index];
    history.push({
      id: `shot-${index}`,
      type: "roll",
      at: at + index * 95000,
      number,
      tier,
      ep,
      badges: ids.slice(index * 8, index * 8 + 4),
      ...(index === 4 ? { flywheel: "boost" } : {}),
      ...(index === 6 ? { skills: ["surge"] } : {}),
    });
  });
  history.push({
    id: "shot-pet",
    type: "pet",
    at: at + 200000,
    productId: "moth",
    name: "Lumen Moth",
  });
  history.push({
    id: "shot-buy",
    type: "purchase",
    at: at + 300000,
    productId: "aurora",
    name: "Aurora Veil",
    ep: 200000,
  });
  history.push({
    id: "shot-rebirth",
    type: "rebirth",
    at: at + 400000,
    count: 1,
    skill: "reborn-drive",
  });
  return {
    ...emptyProgress(),
    profile: {
      id: "shot-profile",
      username: "Player",
      createdAt: at,
      avatar: logo,
    },
    balance: 2412500,
    totalEarned: 8430000,
    discovered: ids.slice(0, 158),
    owned,
    equipped: "aurora",
    equippedSkills: ["surge", "twice"],
    skillCharge: { surge: 5, twice: 3, trail: 2 },
    flywheelCharge: 3,
    pets: PETS.slice(0, 6).map((pet) => pet.id),
    activePet: "jelly",
    skills: ["surge", "trail", "twice", "bedrock", "reborn-drive"],
    rebirths: 1,
    goalId: "quickwind-3",
    history,
  };
}

async function seed(page, logo) {
  const save = seededSave(logo);
  const earlierSave = {
    ...save,
    balance: 1962500,
    totalEarned: 7810000,
    history: save.history.slice(0, 6),
  };
  const savedCopies = JSON.stringify({
    version: 1,
    copies: [
      {
        id: "screenshot-daily-copy",
        at: Date.UTC(2027, 0, 5, 16, 30, 0),
        profileId: save.profile.id,
        owner: null,
        reason: "Earlier saved progress",
        source: "daily",
        raw: JSON.stringify(earlierSave),
      },
    ],
  });
  await page.addInitScript(
    ([
      key,
      value,
      localPlayKey,
      autoRollPrefix,
      historyKey,
      historyValue,
      vaultKey,
      vaultValue,
    ]) => {
      localStorage.setItem(key, value);
      localStorage.setItem(localPlayKey, "1");
      localStorage.setItem("rng-theme", "dark");
      localStorage.setItem("rng-preview-account-v07-9", "1");
      localStorage.setItem(historyKey, historyValue);
      localStorage.setItem(vaultKey, vaultValue);

      localStorage.removeItem(
        `${autoRollPrefix}:${JSON.parse(value).profile.id}`,
      );
      window.__hideAutoRoll = true;
    },
    [
      PROGRESS_KEY,
      JSON.stringify(save),
      LOCAL_PLAY_KEY,
      AUTO_ROLL_KEY,
      SAVE_HISTORY_KEY,
      savedCopies,
      SAVE_VAULT_KEY,
      JSON.stringify({
        at: save.profile.createdAt,
        raw: JSON.stringify(save),
        owner: null,
      }),
    ],
  );
}

function drawLogo(page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 256, 256);
    gradient.addColorStop(0, "#cc68ed");
    gradient.addColorStop(1, "#666ee2");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(102, 128, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(176, 128, 46, 0, Math.PI * 2);
    ctx.stroke();
    return canvas.toDataURL("image/png");
  });
}

async function hideAutoRoll(page) {
  await page.addStyleTag({
    content: ".auto-roll-control { display: none !important; }",
  });
}

const TRACKED_SHOTS = new Set([
  "roll",
  "result",
  "shop",
  "rebirth",
  "save-recovery",
]);

async function shot(page, name, options = {}) {
  if (process.env.SCREENSHOT_ALL !== "1" && !TRACKED_SHOTS.has(name)) return;
  await page.screenshot({
    path: new URL(`${name}.png`, OUT).pathname,
    ...options,
  });
  console.log(`media/${name}.png`);
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? {
        executablePath: process.env.CHROMIUM_PATH,
        args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote"],
      }
    : {},
);
await fs.mkdir(OUT, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
  });

  await mockOperationalStatus(page);

  await seed(page, await drawLogo(page));
  await page.goto(`${BASE}/`);
  await page.waitForSelector(".generate");
  await hideAutoRoll(page);
  await page.locator('.skill-slot[data-skill="surge"]').hover();
  await page.waitForTimeout(700);
  await shot(page, "roll");

  await page.route("**/src/roll.worker.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: `const testWords=[812044]; let testWord=0;
        Object.defineProperty(crypto,'getRandomValues',{value(array){array[0]=testWords[testWord++ % testWords.length];return array;}});\n${await response.text()}`,
    });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  await page.waitForSelector('.roll-experience[data-phase="complete"]', {
    timeout: 20000,
  });
  await page.waitForTimeout(1200);
  await hideAutoRoll(page);
  await shot(page, "result");

  await hideAutoRoll(page);
  const rack = page.locator(".skill-bar");
  await rack.waitFor({ state: "visible" });
  const hovered = page.locator('.skill-slot[data-skill="flywheel"]');
  await hovered.hover();
  await page.waitForTimeout(500);
  const rackBox = await rack.boundingBox();
  const tooltipBox = await hovered.locator(".skill-tooltip").boundingBox();
  const pad = 14;
  const left = Math.min(rackBox.x, tooltipBox.x) - pad;
  const top = Math.min(rackBox.y, tooltipBox.y) - pad;
  const right =
    Math.max(rackBox.x + rackBox.width, tooltipBox.x + tooltipBox.width) + pad;
  const bottom =
    Math.max(rackBox.y + rackBox.height, tooltipBox.y + tooltipBox.height) +
    pad;
  await shot(page, "skills", {
    clip: { x: left, y: top, width: right - left, height: bottom - top },
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${BASE}/shop`);
  await page.waitForSelector(".shop-hub");
  await hideAutoRoll(page);
  await page.waitForTimeout(700);
  await shot(page, "shop");
  await page.goto(`${BASE}/shop/auras`);
  await page.waitForSelector(".shop-crumb");
  await page.waitForTimeout(700);
  await shot(page, "shop-shelf");

  await page.setViewportSize({ width: 1280, height: 1750 });
  await page.goto(`${BASE}/rebirth`);

  await page.waitForSelector(".rebirth-page");
  await page.waitForTimeout(700);
  await shot(page, "rebirth");

  await page.setViewportSize({ width: 1280, height: 1500 });
  await page.goto(`${BASE}/profile`);
  await page.waitForSelector(".profile-history");
  await page.waitForTimeout(600);
  await shot(page, "profile", { fullPage: false });
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.goto(`${BASE}/changelog`);
  await page.waitForTimeout(700);
  await shot(page, "changelog");

  await page.setViewportSize({ width: 1280, height: 1050 });
  await page.goto(`${BASE}/settings/save-recovery`);
  await page.waitForSelector('[data-testid="settings-recovery"]');
  await page.getByTestId("recovery-copy-history:screenshot-daily-copy").click();
  await page.waitForSelector('[data-testid="settings-recovery-details"]');
  await page.waitForTimeout(600);
  await shot(page, "save-recovery");

  await page.goto(`${BASE}/settings`);
  await page.waitForSelector(".settings-group");
  await shot(page, "settings");
  await page.goto(`${BASE}/settings/cloud-account`);
  await page.waitForSelector(".cloud-account");
  await shot(page, "cloud-account");
  await page.goto(`${BASE}/shop/auras/celestial`);
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await page.waitForTimeout(300);
  await shot(page, "light-auras");

  await page.goto(`${BASE}/about`);
  await page.waitForSelector(".about-topics");
  await shot(page, "how-to-play");

  await page.close();
} finally {
  await browser.close();
}
