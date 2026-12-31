import React, { act } from "react";
import { createRoot } from "react-dom/client";
import LocalProfile from "../../src/components/LocalProfile.jsx";
import SharedProfile from "../../src/components/SharedProfile.jsx";
import Rebirth from "../../src/components/Rebirth.jsx";
import RebirthNav from "../../src/components/RebirthNav.jsx";
import { allBadgeMetadata } from "../../src/infinite-badges.js";
import { REBIRTH_TOTAL } from "../../src/rebirth.js";
import {
  createDiscordEndpoint,
  isDiscordOAuthConfigured,
} from "../../src/discord-api.js";
import { resetDiscordWebhookStatusCache } from "../../src/discord-webhook.js";
import {
  encodeShareCard,
  decodeShareCard,
  shareCardData,
} from "../../src/profile-card.js";
import {
  applyProgress,
  emptyProgress,
  parseAndRepairProgress,
  PROGRESS_KEY,
} from "../../src/progress.js";
import {
  packVaultSave,
  unpackVaultSave,
  SAVE_VAULT_TAG,
} from "../../src/save-codec.js";
import {
  snapshotSaveForUpdate,
  recoverSaveAfterUpdate,
  APP_UPDATE_SAVE_KEY,
} from "../../src/app-update.js";
import {
  archiveSavedCopy,
  writeDeviceSaveWithRecovery,
  SAVE_HISTORY_KEY,
} from "../../src/save-vault.js";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

export async function run() {
  const baseAt = Date.UTC(2027, 0, 5, 12, 0, 0);
  const rawSave = JSON.stringify({
    ...emptyProgress(),
    profile: {
      id: "v4-crc-profile",
      username: "CrcPlayer",
      createdAt: baseAt,
      discordHandle: "crc_user",
      discordVerified: true,
      showDiscordBadge: true,
    },
    balance: 250_000,
    totalEarned: 900_000,
    history: [
      {
        id: "550e8400-e29b-41d4-a716-446655440099",
        type: "roll",
        at: baseAt + 500,
        number: 777777,
        tier: "rare",
        ep: 25_000,
        badges: ["palindrome"],
      },
    ],
  });

  const packed = packVaultSave(rawSave);
  check(
    packed.startsWith(SAVE_VAULT_TAG) && unpackVaultSave(packed) === rawSave,
    "CRC32-framed rngvault4 save round-trips bit-identically",
  );

  const mid = Math.floor((SAVE_VAULT_TAG.length + packed.length) / 2);
  const replacement = packed[mid] === "A" ? "B" : "A";
  const flipped = `${packed.slice(0, mid)}${replacement}${packed.slice(mid + 1)}`;
  check(
    unpackVaultSave(flipped) === "",
    "CRC32 envelope rejects single-character transport tampering",
  );

  const localMap = new Map([[PROGRESS_KEY, rawSave]]);
  const scratchMap = new Map();
  const mockLocal = {
    getItem: (k) => localMap.get(k) ?? null,
    setItem: (k, v) => localMap.set(k, String(v)),
    removeItem: (k) => localMap.delete(k),
  };
  const mockScratch = {
    getItem: (k) => scratchMap.get(k) ?? null,
    setItem: (k, v) => scratchMap.set(k, String(v)),
    removeItem: (k) => scratchMap.delete(k),
  };
  snapshotSaveForUpdate({
    storage: mockLocal,
    scratch: mockScratch,
    now: baseAt,
  });
  const scratchEnvelope = JSON.parse(scratchMap.get(APP_UPDATE_SAVE_KEY));
  check(
    typeof scratchEnvelope.raw === "string" &&
      scratchEnvelope.raw.startsWith(SAVE_VAULT_TAG) &&
      scratchEnvelope.raw.length < rawSave.length,
    "APP_UPDATE_SAVE_KEY stores compressed rngvault4 save payload",
  );
  localMap.delete(PROGRESS_KEY);
  const rec = recoverSaveAfterUpdate({
    storage: mockLocal,
    scratch: mockScratch,
    now: baseAt + 1000,
  });
  check(
    rec.recovered && unpackVaultSave(localMap.get(PROGRESS_KEY)) === rawSave,
    "recoverSaveAfterUpdate restores compressed scratch save",
  );

  const quotaMap = new Map();
  let quotaCap = Infinity;
  const quotaStore = {
    getItem: (k) => quotaMap.get(k) ?? null,
    setItem(k, v) {
      const next = new Map(quotaMap);
      next.set(k, String(v));
      const total = [...next.values()].reduce((s, item) => s + item.length, 0);
      if (total > quotaCap) {
        const err = new Error("Full");
        err.name = "QuotaExceededError";
        throw err;
      }
      quotaMap.set(k, String(v));
    },
    removeItem: (k) => quotaMap.delete(k),
  };
  quotaStore.setItem(
    PROGRESS_KEY,
    packVaultSave(JSON.stringify({ ...emptyProgress(), balance: 1 })),
  );
  archiveSavedCopy(rawSave, {
    storage: quotaStore,
    now: baseAt,
    source: "archive",
  });
  const rawArchiveRecord = JSON.parse(quotaStore.getItem(SAVE_HISTORY_KEY))
    .copies[0];
  check(
    !("reason" in rawArchiveRecord) &&
      !("source" in rawArchiveRecord) &&
      !("profileId" in rawArchiveRecord),
    "archiveSavedCopy omits default metadata fields in SAVE_HISTORY_KEY",
  );
  const nextBigRaw = JSON.stringify({
    ...JSON.parse(rawSave),
    balance: 999_999,
    profile: {
      ...JSON.parse(rawSave).profile,
      description: "Quota recovery fallback test",
    },
  });
  quotaCap = packVaultSave(nextBigRaw).length + 8;
  check(
    writeDeviceSaveWithRecovery(quotaStore, PROGRESS_KEY, nextBigRaw) ===
      true &&
      quotaStore.getItem(SAVE_HISTORY_KEY) === null &&
      unpackVaultSave(quotaStore.getItem(PROGRESS_KEY)) === nextBigRaw,
    "writeDeviceSaveWithRecovery falls back to keep=0 when keep=1 still exceeds quota",
  );

  let state = parseAndRepairProgress(rawSave).progress;
  check(
    state.profile.discordVerified === true,
    "parseAndRepairProgress preserves discordVerified flag",
  );
  state = applyProgress(state, {
    type: "profile-discord",
    handle: "manual_edit",
    showBadge: true,
  });
  check(
    state.profile.discordHandle === "manual_edit" &&
      !state.profile.discordVerified,
    "editing Discord handle manually clears previous OAuth verification",
  );
  state = applyProgress(state, {
    type: "profile-discord",
    handle: "verified_otter",
    showBadge: true,
    verified: true,
  });
  const card = shareCardData(state, new Date(baseAt));
  const roundTrippedCard = decodeShareCard(encodeShareCard(card));
  check(
    card.discordVerified === true &&
      roundTrippedCard?.discordHandle === "verified_otter" &&
      roundTrippedCard?.discordVerified === true,
    "shareCardData and encodeShareCard/decodeShareCard preserve discordVerified",
  );

  const oauthEnv = {
    FIREBASE_PROJECT_ID: "rngdle-test",
    DISCORD_CLIENT_ID: "123456789012345678",
    DISCORD_CLIENT_SECRET: "secret_value_1234567890",
    DISCORD_OAUTH_STATE_SECRET: "state_secret_1234567890",
  };
  check(
    isDiscordOAuthConfigured(oauthEnv) && !isDiscordOAuthConfigured({}),
    "isDiscordOAuthConfigured validates Discord OAuth environment variables",
  );

  const endpoint = createDiscordEndpoint({
    clock: () => baseAt,
    verifyToken: async () => ({ uid: "uid-oauth-1" }),
    fetcher: async (url) => {
      const href = String(url);
      if (href.includes("/oauth2/token")) {
        return new Response(JSON.stringify({ access_token: "discord-tok-1" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (href.includes("/users/@me")) {
        return new Response(
          JSON.stringify({
            id: "987654321098765432",
            username: "VerifiedGamer",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    },
  });

  const startRes = await endpoint(
    new Request("https://rngdle.test/api/discord/oauth/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer valid-id-token",
        Origin: "https://rngdle.test",
      },
      body: "{}",
    }),
    oauthEnv,
  );
  const startBody = await startRes.json();
  const setCookie = startRes.headers.get("Set-Cookie") ?? "";
  const nonceMatch = /rngdle_discord_nonce=([^;]+)/.exec(setCookie);
  const stateParam = new URL(startBody.authorizeUrl).searchParams.get("state");

  const cbRes = await endpoint(
    new Request(
      `https://rngdle.test/api/discord/oauth/callback?code=abc123&state=${encodeURIComponent(stateParam)}`,
      {
        headers: { Cookie: `rngdle_discord_nonce=${nonceMatch?.[1] ?? ""}` },
      },
    ),
    oauthEnv,
  );
  const cbHtml = await cbRes.text();
  check(
    cbRes.status === 200 &&
      cbHtml.includes("verifiedgamer") &&
      cbHtml.includes("rngdle-discord-oauth"),
    "Discord OAuth start + callback validates HMAC state/cookie and returns verified handle",
  );

  resetDiscordWebhookStatusCache();
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes("/api/discord/oauth/status")) {
      return new Response(
        JSON.stringify({ ok: true, configured: true, oauthConfigured: true }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ ok: true, configured: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => {
      root.render(
        <LocalProfile
          profile={state.profile}
          progress={state}
          cloudAccount={{ uid: "uid-oauth-1", email: "otter@example.com" }}
          onAction={async () => ({ ok: true })}
          onContinue={() => {}}
          getIdToken={async () => "valid-id-token"}
        />,
      );
    });
    await settle();
    check(
      Boolean(host.querySelector('[data-testid="discord-oauth-button"]')) &&
        Boolean(
          host.querySelector('[data-testid="discord-verified-status"]'),
        ) &&
        Boolean(host.querySelector('[data-discord-verified="true"]')),
      "LocalProfile renders OAuth verify button and verified Discord badge when configured",
    );

    await act(async () => {
      root.render(
        <SharedProfile card={roundTrippedCard} onContinue={() => {}} />,
      );
    });
    await settle();
    check(
      Boolean(host.querySelector('[data-discord-verified="true"]')),
      "SharedProfile renders verified Discord badge from decoded card",
    );

    const badgeIds = allBadgeMetadata.map((b) => b.id);
    const postRollbackProgress = {
      ...emptyProgress(),
      profile: state.profile,
      discovered: badgeIds.slice(0, 61),
      rebirths: 0,
      ultraRebirths: 0,
      rollbacks: 1,
      cycleEarnedEP: 1_250_000,
      history: [
        {
          id: "rb-roll-1",
          type: "roll",
          at: baseAt,
          number: 777777,
          tier: "rare",
          ep: 1_250_000,
          badges: [],
        },
      ],
    };

    await act(async () => {
      root.render(
        <>
          <RebirthNav
            progress={postRollbackProgress}
            active={false}
            onClick={() => {}}
          />
          <Rebirth
            progress={postRollbackProgress}
            onAction={async () => ({ ok: true })}
            onDone={() => {}}
            navigate={() => {}}
          />
        </>,
      );
    });
    await settle();
    const navBtn = host.querySelector(".rebirth-nav");
    check(
      Boolean(navBtn?.classList.contains("is-ready")) &&
        navBtn?.textContent?.includes("Ready") &&
        Boolean(host.querySelector(".rebirth-gauge.is-ready")) &&
        host.querySelectorAll(".rebirth-meter").length === 2,
      "RebirthNav and Rebirth page track live step readiness and dual badge/EP meters after Rollbacks",
    );

    const prestigeProgress = {
      ...postRollbackProgress,
      rebirths: REBIRTH_TOTAL,
      ultraRebirths: 1,
      rollbacks: 0,
      discovered: badgeIds.slice(0, 100),
      cycleEarnedEP: 10_000_000,
    };
    await act(async () => {
      root.render(
        <Rebirth
          progress={prestigeProgress}
          onAction={async () => ({ ok: true })}
          onDone={() => {}}
          navigate={() => {}}
        />,
      );
    });
    await settle();
    check(
      host
        .querySelector("#rebirth-preview-title")
        ?.textContent?.includes("If you prestige right now") &&
        !host.textContent?.includes("You have seen it all"),
      "Rebirth page adapts preview heading for Prestige/Rollback and removes 'You have seen it all'",
    );
  } finally {
    await act(async () => root.unmount());
    host.remove();
    globalThis.fetch = origFetch;
    resetDiscordWebhookStatusCache();
  }

  if (results.some((entry) => !entry.ok)) {
    process.exitCode = 1;
  }
}
