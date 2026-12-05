import {
  emptyProgress,
  PROGRESS_KEY,
  PRE_REPAIR_BACKUP_KEY,
} from "../src/progress.js";
import { writeDeviceSave } from "../src/local-save.js";
import { chooseLocalPlay } from "../src/local-play.js";
import { SAVE_VAULT_KEY, SAVE_HISTORY_KEY } from "../src/save-vault.js";

export function seedWinterSandbox(storage, now) {
  if (
    [
      PROGRESS_KEY,
      PRE_REPAIR_BACKUP_KEY,
      SAVE_VAULT_KEY,
      SAVE_HISTORY_KEY,
    ].some((key) => storage.getItem(key) !== null)
  )
    return false;
  const progress = emptyProgress();
  progress.profile = {
    id: "sandbox-profile",
    username: "Sandbox",
    createdAt: Math.ceil(now),
    description: "",
  };
  progress.balance = 10000000;
  progress.totalEarned = 10000000;
  progress.rngmas.snowcoins = 250;
  progress.rngmas.snowcoinsEarned = 250;
  progress.owned = [
    "quickwind-1",
    "quickwind-2",
    "quickwind-3",
    "quickwind-4",
    "clockwork-1",
    "clockwork-2",
    "clockwork-3",
    "clockwork-4",
    "clockwork-5",
    "clockwork-6",
  ];
  writeDeviceSave(storage, PROGRESS_KEY, JSON.stringify(progress));
  chooseLocalPlay(true, storage);
  return true;
}
