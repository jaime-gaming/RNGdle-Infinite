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
import { gameNow } from "./game-clock.js";
import { LOCAL_PLAY_KEY } from "./local-play.js";
import { packDeviceSave } from "./local-save.js";
import { PROGRESS_KEY, emptyProgress, parseProgress } from "./progress.js";
import { SKIP_HOLD_LIMIT, emptyTasks } from "./tasks.js";

const PREVIEW_SEED_FLAG = "rng-preview-account-v07-3";

const TARGET_EP = 50_000_000;
const TARGET_BANKED = Object.freeze({
  "chest-common": 5,
  "chest-rare": 3,
  "chest-epic": 2,
  "chest-mythic": 1,
  "chest-godly": 1,
  "chest-s3-common": 4,
  "chest-s3-rare": 2,
  "chest-s3-epic": 1,
});

export function applyPreviewAccountResources() {
  if (!import.meta.env?.DEV) return;
  if (typeof window === "undefined") return;
  let storage;
  try {
    storage = window.localStorage;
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
    const parsed = raw ? parseProgress(raw) : emptyProgress();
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

    const prevPass = {
      ...emptyBattlePass(),
      ...(base.battlePass ?? {}),
      seasonId: BATTLE_PASS_CURRENT_SEASON.id,
    };
    let boosts = prevPass.boosts;
    boosts = grantBoost(boosts, "boost-spark", 2, now);
    boosts = grantBoost(boosts, "boost-surge", 2, now);
    boosts = grantBoost(boosts, "boost-overdrive", 1, now);

    const prevTasks = base.tasks ?? emptyTasks();
    const nextBalance = Math.max(base.balance ?? 0, TARGET_EP);
    const nextTotalEarned = Math.max(base.totalEarned ?? 0, nextBalance);
    const next = {
      ...base,
      balance: nextBalance,
      totalEarned: nextTotalEarned,
      chests,
      battlePass: {
        ...prevPass,
        xp: Math.max(prevPass.xp ?? 0, BATTLE_PASS_MAX_XP),
        premium: true,
        overflow: Math.max(prevPass.overflow ?? 0, 1_250),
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

    const encoded = packDeviceSave(next);
    storage.setItem(PROGRESS_KEY, encoded);
    storage.setItem(LOCAL_PLAY_KEY, "1");
    storage.setItem(PREVIEW_SEED_FLAG, "1");
  } catch {}
}
