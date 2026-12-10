import {
  BATTLE_PASS_CURRENT_SEASON,
  BATTLE_PASS_MAX_XP,
  emptyBattlePass,
  grantBoost,
} from "./battle-pass.js";
import {
  addBankedChests,
  bankedChestCount,
  emptyChestStats,
} from "./chests.js";
import { readCloudOwner } from "./cloud-save.js";
import { stripEventBioTags } from "./event-badges.js";
import { gameNow } from "./game-clock.js";
import { allBadgeMetadata } from "./infinite-badges.js";
import { LOCAL_PLAY_KEY } from "./local-play.js";
import { packDeviceSave, writePackedDeviceSave } from "./local-save.js";
import { PETS } from "./pets.js";
import { PROGRESS_KEY, emptyProgress, parseProgress } from "./progress.js";
import { RNGMAS_ID, emptyRngmas } from "./rngmas.js";
import { unpackVaultSave, writeVault } from "./save-vault.js";
import { productById } from "./shop-data.js";
import { SKILLS, skillSlots, skillTakesSlot } from "./skills.js";
import { SKIP_HOLD_LIMIT, emptyTasks } from "./tasks.js";

const PREVIEW_SEED_FLAG = "rng-preview-account-v07-10";

const TARGET_EP = 250_000_000;
const TARGET_TOTAL_EARNED = 500_000_000;
const TARGET_CYCLE_EARNED = 100_000_000;
const TARGET_REBIRTHS = 6;
const TARGET_ULTRA_REBIRTHS = 3;
const TARGET_ROLLBACKS = 1;
const EXCLUDED_OWNED_IDS = new Set(["task-skip", "battle-pass-premium"]);
const TARGET_BANKED = Object.freeze({
  "chest-common": 15,
  "chest-rare": 10,
  "chest-epic": 8,
  "chest-mythic": 5,
  "chest-godly": 5,
  "chest-s3-common": 12,
  "chest-s3-rare": 8,
  "chest-s3-epic": 5,
  "chest-s3-upgradable": 6,
});

function buildMaxOwned(existing = []) {
  const merged = new Set(existing);
  for (const id of productById.keys()) {
    if (!EXCLUDED_OWNED_IDS.has(id)) merged.add(id);
  }
  return [...merged];
}

function buildMaxEquippedSkills(existing = [], owned = [], unlocked = []) {
  if (Array.isArray(existing) && existing.length > 0) return existing;
  const maxSlots = skillSlots(owned);
  const picked = [];
  let taken = 0;
  for (const id of unlocked) {
    if (skillTakesSlot(id)) {
      if (taken >= maxSlots) continue;
      taken += 1;
    }
    picked.push(id);
    if (taken >= maxSlots) break;
  }
  return picked;
}

export function applyPreviewAccountResources(options = {}) {
  if (
    !options.force &&
    (!import.meta.env?.DEV || import.meta.env?.MODE === "test")
  )
    return;
  if (typeof window === "undefined") return;
  let storage;
  try {
    storage = options.storage ?? window.localStorage;
    if (!storage) return;
    if (storage.getItem(PREVIEW_SEED_FLAG) === "1") return;
    const owner = readCloudOwner(storage);
    if (owner && owner.trim().length > 0) {
      storage.setItem(PREVIEW_SEED_FLAG, "1");
      return;
    }
  } catch {
    return;
  }

  try {
    const raw = storage.getItem(PROGRESS_KEY);
    const decodedRaw = raw ? unpackVaultSave(raw) : "";
    const parsed = decodedRaw ? parseProgress(decodedRaw) : emptyProgress();
    const now = Math.ceil(gameNow());
    const base = parsed?.profile
      ? parsed
      : {
          ...emptyProgress(),
          profile: {
            id: "preview-local-account",
            username: "previewer",
            createdAt: now,
          },
        };

    let chests = base.chests ?? emptyChestStats();
    for (const [chestId, desired] of Object.entries(TARGET_BANKED)) {
      const current = bankedChestCount(chests, chestId);
      if (current < desired) {
        chests = addBankedChests(chests, chestId, desired - current);
      }
    }

    const owned = buildMaxOwned(base.owned);
    const pets = [
      ...new Set([...(base.pets ?? []), ...PETS.map((pet) => pet.id)]),
    ];
    const skills = [
      ...new Set([...(base.skills ?? []), ...SKILLS.map((skill) => skill.id)]),
    ];
    const discovered = [
      ...new Set([
        ...(base.discovered ?? []),
        ...allBadgeMetadata.map((badge) => badge.id),
      ]),
    ];

    const prevPass = {
      ...emptyBattlePass(),
      ...(base.battlePass ?? {}),
      seasonId: BATTLE_PASS_CURRENT_SEASON.id,
    };
    let boosts = prevPass.boosts;
    boosts = grantBoost(boosts, "boost-spark", 5, now);
    boosts = grantBoost(boosts, "boost-surge", 5, now);
    boosts = grantBoost(boosts, "boost-overdrive", 5, now);

    const prevTasks = base.tasks ?? emptyTasks();
    const nextBalance = Math.max(base.balance ?? 0, TARGET_EP);
    const nextTotalEarned = Math.max(
      base.totalEarned ?? 0,
      TARGET_TOTAL_EARNED,
      nextBalance,
    );
    const nextCycleEarned = Math.max(
      base.cycleEarnedEP ?? 0,
      TARGET_CYCLE_EARNED,
    );
    const prevEvents =
      base.events && typeof base.events === "object" ? base.events : {};
    const next = {
      ...base,
      balance: nextBalance,
      totalEarned: nextTotalEarned,
      cycleEarnedEP: nextCycleEarned,
      discovered,
      owned,
      equipped:
        base.equipped && base.equipped !== "none"
          ? base.equipped
          : "pass-silver-thread",
      pets,
      activePet:
        base.activePet && base.activePet !== "none"
          ? base.activePet
          : (PETS[0]?.id ?? "none"),
      skills,
      equippedSkills: buildMaxEquippedSkills(
        base.equippedSkills,
        owned,
        skills,
      ),
      rebirths: Math.max(base.rebirths ?? 0, TARGET_REBIRTHS),
      ultraRebirths: Math.max(base.ultraRebirths ?? 0, TARGET_ULTRA_REBIRTHS),
      rollbacks: Math.max(base.rollbacks ?? 0, TARGET_ROLLBACKS),
      chests,
      rngmas: {
        ...emptyRngmas(),
        ...(base.rngmas ?? {}),
        participant: true,
      },
      events: {
        ...prevEvents,
        "rngween-2026": prevEvents["rngween-2026"] ?? {
          at: Date.UTC(2026, 9, 28, 12),
        },
        [RNGMAS_ID]: prevEvents[RNGMAS_ID] ?? {
          at: Date.UTC(2026, 11, 10, 12),
        },
      },
      profile: base.profile
        ? {
            ...base.profile,
            description:
              typeof base.profile.description === "string" &&
              base.profile.description !== "Vault collector"
                ? stripEventBioTags(base.profile.description)
                : "",
            eventBadges:
              base.profile.eventBadges?.length > 0
                ? base.profile.eventBadges.filter(
                    (id) =>
                      id !== "Season1" &&
                      id !== "Season3" &&
                      id !== "BlackFriday2026",
                  )
                : ["RNGween2026", "RNGmas2026"],
          }
        : base.profile,
      battlePass: {
        ...prevPass,
        xp: Math.max(prevPass.xp ?? 0, BATTLE_PASS_MAX_XP),
        premium: true,
        overflow: Math.max(prevPass.overflow ?? 0, 2_250),
        boosts,
      },
      tasks: {
        ...prevTasks,
        skip: {
          ...(prevTasks.skip ?? { tokens: 0, bought: [] }),
          tokens: SKIP_HOLD_LIMIT,
        },
      },
    };

    const serialized = JSON.stringify(next);
    const packedSave = packDeviceSave(serialized);
    writePackedDeviceSave(storage, PROGRESS_KEY, packedSave);
    writeVault(serialized, {
      storage,
      now,
      minGapMs: 0,
      packed: packedSave.packed,
    });
    storage.setItem(LOCAL_PLAY_KEY, "1");
    storage.setItem(PREVIEW_SEED_FLAG, "1");
  } catch (error) {
    console.warn("[preview-seed] failed to seed preview account", error);
  }
}
