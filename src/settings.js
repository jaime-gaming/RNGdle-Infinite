import gameIndex from "./data/game-index.json" with { type: "json" };

export const SETTINGS_KEY = "rng-infinite-settings-v1";
export const NOTIFICATION_RANKS = Object.freeze(
  gameIndex.tiers.map(({ id }) => id),
);

export function rankMeetsMinimum(actualRank, minimumRank) {
  const actual = NOTIFICATION_RANKS.indexOf(actualRank);
  const minimum = NOTIFICATION_RANKS.indexOf(minimumRank);
  return actual >= 0 && minimum >= 0 && actual >= minimum;
}

export const defaultSettings = {
  notifyReady: false,
  notifySound: false,
  notifyRankEnabled: false,
  notifyRank: null,

  christmasMode: true,
  compactNumbers: false,
  showSkillBar: true,
  skillBarCollapsed: false,
  showGoalRecap: true,
  confirmPurchases: true,

  autoRollDefault: false,
  // Offline rewards can arrive as a full-screen summary or as a quiet toast.
  // Both credit exactly the same rolls; only the presentation differs.
  offlineSummary: "full",
  skillGroups: [],
};

export const SKILL_GROUP_LIMIT = 8;
export const SKILL_GROUP_NAME_LIMIT = 24;

export function parseSkillGroups(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const usedSkills = new Set();
  const usedIds = new Set();
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const id =
      typeof item.id === "string" && /^[a-zA-Z0-9_-]{1,40}$/.test(item.id)
        ? item.id
        : null;
    if (!id || usedIds.has(id)) continue;
    const rawName = typeof item.name === "string" ? item.name.trim() : "";
    const name =
      Array.from(rawName).slice(0, SKILL_GROUP_NAME_LIMIT).join("") || "Group";
    if (!Array.isArray(item.skills)) continue;
    const skills = [];
    for (const skillId of item.skills) {
      if (
        typeof skillId !== "string" ||
        !skillId ||
        skillId.length > 40 ||
        usedSkills.has(skillId)
      )
        continue;
      usedSkills.add(skillId);
      skills.push(skillId);
    }
    if (skills.length < 2) {
      for (const s of skills) usedSkills.delete(s);
      continue;
    }
    usedIds.add(id);
    out.push({ id, name, skills });
    if (out.length >= SKILL_GROUP_LIMIT) break;
  }
  return out;
}

export function applySkillDropToGroups(groups, draggedId, target) {
  const clean = parseSkillGroups(groups);
  if (typeof draggedId !== "string" || !draggedId) return clean;
  if (!target || typeof target !== "object") return clean;

  if (target.kind === "skill" && target.skillId === draggedId) return clean;

  const stripped = [];
  let sourceGroupName = "";
  for (const g of clean) {
    if (g.skills.includes(draggedId)) {
      if (target.kind === "group" && target.groupId === g.id) {
        return clean;
      }
      sourceGroupName = g.name;
      const remaining = g.skills.filter((s) => s !== draggedId);
      if (remaining.length >= 2) {
        stripped.push({ ...g, skills: remaining });
      }
    } else {
      stripped.push(g);
    }
  }

  if (target.kind === "ungroup") {
    return parseSkillGroups(stripped);
  }

  if (target.kind === "group" && typeof target.groupId === "string") {
    const next = stripped.map((g) =>
      g.id === target.groupId
        ? { ...g, skills: [...g.skills, draggedId] }
        : g,
    );
    return parseSkillGroups(next);
  }

  if (target.kind === "skill" && typeof target.skillId === "string") {
    const existingIdx = stripped.findIndex((g) =>
      g.skills.includes(target.skillId),
    );
    if (existingIdx >= 0) {
      const next = stripped.map((g, idx) =>
        idx === existingIdx ? { ...g, skills: [...g.skills, draggedId] } : g,
      );
      return parseSkillGroups(next);
    }
    if (stripped.length >= SKILL_GROUP_LIMIT) return clean;
    const usedNames = new Set(stripped.map((g) => g.name));
    let n = stripped.length + 1;
    let defaultName =
      sourceGroupName && !usedNames.has(sourceGroupName)
        ? sourceGroupName
        : `Group ${n}`;
    while (usedNames.has(defaultName)) {
      n += 1;
      defaultName = `Group ${n}`;
    }
    const id = `grp-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;
    return parseSkillGroups([
      ...stripped,
      { id, name: defaultName, skills: [target.skillId, draggedId] },
    ]);
  }

  return clean;
}

export function renameSkillGroup(groups, groupId, nextName) {
  const trimmed = Array.from(String(nextName ?? "").trim())
    .slice(0, SKILL_GROUP_NAME_LIMIT)
    .join("");
  if (!trimmed) return parseSkillGroups(groups);
  return parseSkillGroups(
    (groups ?? []).map((g) => (g.id === groupId ? { ...g, name: trimmed } : g)),
  );
}

export function ungroupSkillGroup(groups, groupId) {
  return parseSkillGroups((groups ?? []).filter((g) => g.id !== groupId));
}

const OFFLINE_SUMMARY_MODES = ["full", "toast"];

const booleans = [
  "christmasMode",
  "notifyReady",
  "notifySound",
  "notifyRankEnabled",
  "compactNumbers",
  "showSkillBar",
  "skillBarCollapsed",
  "showGoalRecap",
  "confirmPurchases",
  "autoRollDefault",
];

export function parseSettings(raw) {
  if (raw == null) return { ...defaultSettings };
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ...defaultSettings };
  }
  if (!value || typeof value !== "object") return { ...defaultSettings };
  const next = { ...defaultSettings };
  for (const key of booleans)
    if (typeof value[key] === "boolean") next[key] = value[key];
  if (NOTIFICATION_RANKS.includes(value.notifyRank))
    next.notifyRank = value.notifyRank;
  if (OFFLINE_SUMMARY_MODES.includes(value.offlineSummary))
    next.offlineSummary = value.offlineSummary;
  if (Array.isArray(value.skillGroups))
    next.skillGroups = parseSkillGroups(value.skillGroups);

  if (
    typeof value.showFlywheelMeter === "boolean" &&
    value.showSkillBar == null
  )
    next.showSkillBar = value.showFlywheelMeter;
  return next;
}

export function loadSettings() {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY));
  } catch {
    return { ...defaultSettings };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
