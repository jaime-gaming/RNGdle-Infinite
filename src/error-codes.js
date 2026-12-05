const entries = [
  ["UI", 101, "A page could not render."],
  ["UI", 102, "A dialog could not open."],
  ["UI", 103, "A control could not be activated."],
  ["UI", 104, "A screen could not be loaded."],
  ["UI", 105, "A visual component failed."],
  ["UI", 106, "A theme could not be applied."],
  ["UI", 107, "A layout could not be displayed."],
  ["UI", 108, "A page transition failed."],
  ["UI", 109, "An animation could not run."],
  ["UI", 110, "A menu could not be displayed."],
  ["UI", 111, "A form could not be submitted."],
  ["UI", 112, "A notification could not be shown."],
  ["UI", 113, "A visual asset could not be loaded."],
  ["UI", 114, "A browser feature is unavailable."],
  ["UI", 115, "The interface encountered an unexpected issue."],
  ["SV", 201, "The device save could not be read."],
  ["SV", 202, "The device save could not be written."],
  ["SV", 203, "The save format is invalid."],
  ["SV", 204, "The save could not be recovered."],
  ["SV", 205, "The save could not be restored."],
  ["SV", 206, "The save could not be deleted."],
  ["SV", 207, "The save could not be backed up."],
  ["SV", 208, "The save changed in another tab."],
  ["SV", 209, "The save could not be repaired."],
  ["SV", 210, "Device storage is full or unavailable."],
  ["SV", 211, "A save copy belongs to another account."],
  ["SV", 212, "The save was not safely changed."],
  ["SV", 213, "The save recovery copy could not be removed."],
  ["SV", 214, "Progress could not be updated."],
  ["SV", 215, "A save operation was cancelled."],
  ["CL", 301, "Cloud progress could not be loaded."],
  ["CL", 302, "Cloud progress could not be synchronized."],
  ["CL", 303, "Cloud access was denied."],
  ["CL", 304, "The cloud service is unavailable."],
  ["CL", 305, "Cloud progress needs a choice."],
  ["CL", 306, "Cloud storage quota was reached."],
  ["CL", 307, "The signed-in account changed."],
  ["CL", 308, "The account could not be verified."],
  ["CL", 309, "A cloud profile could not be created."],
  ["CL", 310, "A cloud profile could not be updated."],
  ["CL", 311, "Cloud privacy settings could not be changed."],
  ["CL", 312, "The cloud save could not be deleted."],
  ["CL", 313, "A cloud request timed out."],
  ["CL", 314, "Online play is waiting for account data."],
  ["CL", 315, "Cloud sync paused; device progress is available."],
  ["CL", 316, "Cloud setup could not be verified."],
  ["CL", 317, "The Cloud save could not be checked."],
  ["CL", 318, "The Cloud roll service could not be checked."],
  ["AC", 401, "Sign-in could not be completed."],
  ["AC", 402, "The sign-in session expired."],
  ["AC", 403, "The account needs a password."],
  ["AC", 404, "The sign-in link could not be confirmed."],
  ["AC", 405, "The account could not be deleted."],
  ["AC", 406, "The profile name is unavailable."],
  ["AC", 407, "The profile name could not be changed."],
  ["AC", 408, "The profile logo could not be changed."],
  ["AC", 409, "The profile could not be registered."],
  ["AC", 410, "The profile is no longer active."],
  ["AC", 411, "The account is not linked to this save."],
  ["AC", 412, "The profile privacy setting could not be saved."],
  ["GM", 501, "The roll could not be generated."],
  ["GM", 502, "The roll could not be settled."],
  ["GM", 503, "The action could not be completed."],
  ["GM", 504, "The cooldown is not ready."],
  ["GM", 505, "The action was cancelled because the game reset."],
  ["GM", 506, "The game data could not be loaded."],
  ["GM", 507, "A skill could not be activated."],
  ["GM", 508, "The reward could not be claimed."],
  ["GM", 509, "The upgrade could not be purchased."],
  ["GM", 510, "There is not enough EP for this purchase."],
  ["GM", 511, "This item is not available right now."],
  ["GM", 512, "The task could not be changed."],
  ["GM", 513, "The pass is not open for upgrades."],
  ["GM", 514, "This pass is already unlocked."],
  ["GM", 515, "The action is not valid in the current game state."],
  ["GM", 516, "A game rule could not be checked."],
  ["GM", 517, "The run could not be saved."],
  ["GM", 518, "The game is temporarily paused for maintenance."],
  ["GM", 519, "This action is not available offline."],
  ["GM", 520, "The purchase could not be confirmed."],
  ["NT", 601, "A network request failed."],
  ["NT", 602, "The connection was interrupted."],
  ["NT", 603, "The request took too long."],
  ["NT", 604, "The server returned an unexpected response."],
  ["NT", 605, "The service is temporarily unavailable."],
  ["NT", 606, "The request could not be completed securely."],
  ["NT", 607, "The service rejected this request."],
  ["NT", 608, "The requested data could not be found."],
  ["NT", 609, "A network response could not be processed."],
  ["NT", 610, "The request could not be retried."],
  ["IN", 701, "A game invariant was not satisfied."],
  ["IN", 702, "An expected game record is missing."],
  ["IN", 703, "An unexpected game state was found."],
  ["IN", 704, "A calculation returned an invalid result."],
  ["IN", 705, "A required game value is invalid."],
  ["IN", 706, "A game event could not be applied."],
  ["IN", 707, "A game event was already processed."],
  ["IN", 708, "A reward record could not be verified."],
  ["IN", 709, "The active season could not be verified."],
  ["IN", 710, "An unexpected internal error occurred."],
];

export const ERROR_CATALOG = Object.freeze(
  entries.map(([group, number, description]) => ({
    id: `${group}${String(number).padStart(3, "0")}`,
    description,
  })),
);

const byId = new Map(ERROR_CATALOG.map((entry) => [entry.id, entry]));
const classifiers = [
  [
    /page|render|layout|dialog|menu|theme|visual|button|control|animation/i,
    "UI101",
  ],
  [/quota/i, "CL306"],
  [/permission-denied|access denied|rejected/i, "CL303"],
  [/needs-choice|choose which progress|conflict/i, "CL305"],
  [/cloud.*(?:load|open)|online progress.*load/i, "CL301"],
  [/cloud.*(?:sync|back up|backup)|backed up online/i, "CL302"],
  [/cloud.*(?:unavailable|service)/i, "CL304"],
  [/account changed|signed-in account changed/i, "CL307"],
  [/account.*(?:verify|unverified)|not verified/i, "CL308"],
  [/cloud profile.*creat|profile.*could not be created/i, "CL309"],
  [/cloud profile.*updat|online profile.*changed/i, "CL310"],
  [/privacy/i, "CL311"],
  [/cloud.*delet|online save.*removed/i, "CL312"],
  [/timed? ?out|timeout/i, "NT603"],
  [/firebase|firestore|cloud|online save|online progress/i, "CL304"],
  [/still loading|loading.*progress/i, "CL314"],
  [/paused.*maintenance|maintenance/i, "GM518"],
  [/storage.*(?:full|unavailable)|quotaexceeded/i, "SV210"],
  [/another tab|changed in another/i, "SV208"],
  [/recover/i, "SV204"],
  [/restor/i, "SV205"],
  [/delet.*save|save.*delet/i, "SV206"],
  [/repair/i, "SV209"],
  [/back.?up/i, "SV207"],
  [/save.*(?:read|open)|could not be opened/i, "SV201"],
  [/save.*(?:writ|saved)|could not be saved/i, "SV202"],
  [/another.*account|different.*account|belongs to/i, "AC411"],
  [/password/i, "AC403"],
  [/sign.?in|session|account/i, "AC401"],
  [/name.*(?:reserved|already)|name.*unavailable/i, "AC406"],
  [/profile.*(?:register|creat)/i, "AC409"],
  [/profile.*(?:logo|avatar)/i, "AC408"],
  [/profile.*(?:name|renam)/i, "AC407"],
  [/not enough.*ep|ep.*not enough/i, "GM510"],
  [/pass.*(?:not open|not available)/i, "GM513"],
  [/already unlocked/i, "GM514"],
  [/task/i, "GM512"],
  [/roll/i, "GM501"],
  [/cooldown/i, "GM504"],
  [/reward|claim/i, "GM508"],
  [/purchase|buy|shop/i, "GM509"],
  [/skill/i, "GM507"],
  [/game data/i, "GM506"],
  [
    /could not be completed|unexpected internal|progress could not be updated/i,
    "IN710",
  ],
  [/network|connection|request|server/i, "NT601"],
  [/invalid|unexpected|invariant/i, "IN710"],
];

const GAME_AUTHORITY_REFERENCES = Object.freeze({
  "cloud-restricted": "CL303",
  "restriction-pending": "CL303",
  "sign-in-required": "AC402",
  "account-changed": "CL307",
  "request-not-secure": "NT606",
  "game-security-unavailable": "NT605",
  "cloud-save-unavailable": "CL304",
  "cloud-save-not-ready": "CL314",
  "cloud-profile-changed": "CL314",
  "roll-not-ready": "GM504",
  "idempotency-conflict": "GM515",
  "invalid-game-response": "NT604",
});

const GAME_AUTHORITY_HINT_REFERENCES = Object.freeze({
  deployment: "CL316",
  save: "CL317",
  dependency: "CL318",
  "sign-in": "AC402",
});

// The deployment self-check reports which setup step failed. These stay in the
// same CL316 family so a player's reference still points at deployment setup,
// while the Worker log and the health tool carry the exact cause.
const GAME_AUTHORITY_SETUP_REFERENCES = Object.freeze({
  "service-account-missing": "CL316",
  "token-unavailable": "CL316",
  "firestore-unreachable": "CL318",
  "project-id-missing": "CL316",
  "game-session-binding-missing": "CL316",
});

function classify(message, fallback) {
  for (const [pattern, id] of classifiers) if (pattern.test(message)) return id;
  return byId.has(fallback) ? fallback : "GM503";
}

export function errorReference(message = "", fallback = "GM503") {
  return classify(String(message ?? ""), fallback);
}

export function gameAuthorityErrorReference(
  code,
  message = "",
  hint = "",
  setupIssue = "",
) {
  if (
    ["game-security-unavailable", "cloud-save-unavailable"].includes(code) &&
    typeof setupIssue === "string" &&
    Object.hasOwn(GAME_AUTHORITY_SETUP_REFERENCES, setupIssue)
  )
    return GAME_AUTHORITY_SETUP_REFERENCES[setupIssue];
  if (
    ["game-security-unavailable", "cloud-save-unavailable"].includes(code) &&
    Object.hasOwn(GAME_AUTHORITY_HINT_REFERENCES, hint)
  )
    return GAME_AUTHORITY_HINT_REFERENCES[hint];
  if (Object.hasOwn(GAME_AUTHORITY_REFERENCES, code))
    return GAME_AUTHORITY_REFERENCES[code];
  return errorReference(message, "GM516");
}

// Codes where the Cloud roll path is transiently unable to verify, so the same
// roll can be issued locally and settled again once Cloud answers. Everything
// else (paused access, a moved profile, a far-future cooldown, an insecure
// request) is a decision the server already made and must not be bypassed.
export const LOCAL_FALLBACK_CODES = Object.freeze([
  "game-security-unavailable",
  "cloud-save-unavailable",
  "cloud-save-not-ready",
  "cloud-profile-changed",
]);

export function allowsLocalFallback(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  if (!LOCAL_FALLBACK_CODES.includes(code)) return false;
  const status = error?.status ?? 0;
  // 0 means the request never left the browser: that is the same kind of
  // outage as a 5xx, not a server decision.
  return (
    Number.isInteger(status) &&
    (status === 0 || (status >= 500 && status <= 599))
  );
}

const GAME_UNAVAILABLE_REASONS = Object.freeze({
  offline: "offline",
  signIn: "sign-in",
  provider: "provider",
  browserSettings: "browser-settings",
  server: "server",
  deployment: "deployment",
});

// The support reference already says that Cloud verification is unavailable.
// These reasons say what the player can actually do about it.
export function cloudUnavailableReason({
  online = true,
  status = 0,
  code = "",
  message = "",
  hint = "",
} = {}) {
  if (online === false) return GAME_UNAVAILABLE_REASONS.offline;
  if (status === 503 && hint === "deployment")
    return GAME_UNAVAILABLE_REASONS.deployment;
  if (status === 401 || code === "sign-in-required")
    return GAME_UNAVAILABLE_REASONS.signIn;
  if (status === 403 || status === 429)
    return GAME_UNAVAILABLE_REASONS.provider;
  if (status === 0)
    return /failed to fetch|networkerror|load failed|blocked/i.test(
      String(message),
    )
      ? GAME_UNAVAILABLE_REASONS.browserSettings
      : GAME_UNAVAILABLE_REASONS.server;
  return GAME_UNAVAILABLE_REASONS.server;
}

export function isErrorReference(value) {
  return (
    typeof value === "string" &&
    /^[A-Z]{2}[0-9]{3}$/.test(value) &&
    byId.has(value)
  );
}
