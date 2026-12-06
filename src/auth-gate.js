export function cloudGameAccess({
  required = true,
  configured = false,
  authReady = false,
  userId = null,
  passwordRequired = false,
  localPlay = false,
  localProfileRequired = false,
  maintenance = false,
  twoFactorPending = false,
} = {}) {
  if (twoFactorPending && !localPlay) {
    return {
      allowed: false,
      reason: "two-factor-pending",
      message:
        "Confirm the sign-in link we emailed you to finish signing in on this device.",
    };
  }

  if (maintenance) {
    return {
      allowed: true,
      message:
        "Online features are paused during maintenance; progress on this device keeps working.",
    };
  }
  if (userId && passwordRequired)
    return {
      allowed: false,
      reason: "password-required",
      message:
        "Add a password to your Google sign-in before playing online, or sign out to play locally.",
    };
  if (localPlay && !userId && localProfileRequired)
    return {
      allowed: false,
      reason: "local-profile-required",
      message: "Choose a profile alias to save your progress on this device.",
    };
  if (localPlay && !userId) return { allowed: true, message: "" };
  if (!required) return { allowed: true, message: "" };
  if (!configured)
    return {
      allowed: false,
      reason: "sign-in-unavailable",
      message: "Online sign-in is unavailable here. You can continue locally.",
    };
  if (!authReady)
    return {
      allowed: false,
      reason: "checking",
      message: "Checking your account…",
    };
  if (!userId)
    return {
      allowed: false,
      message:
        "RNGdle Infinite needs an account to play. Sign in or create one to start rolling; saved progress is backed up online.",
      reason: "account-required",
    };
  return { allowed: true, message: "" };
}

const GATE_COPY = {
  "account-required": {
    title: "An account is required to roll",
    detail:
      "Look around as much as you like: the Shop, Pass, Tasks and Badges are open. A roll writes to a save, so it needs an account (or a local profile) to belong to.",
  },
  checking: {
    title: "Checking your account",
    detail: "This takes a moment. If it stays here, reload the page.",
  },
  "sign-in-unavailable": {
    title: "Sign-in is unavailable",
    detail:
      "The online service could not be reached from this build. Local play is available from Settings.",
  },
  "password-required": {
    title: "Add a password first",
    detail:
      "Your Google sign-in needs a password before playing online, or you can sign out.",
  },
  "two-factor-pending": {
    title: "Confirm your sign-in",
    detail: "Open the sign-in link we emailed you, then come back to this tab.",
  },
  "local-profile-required": {
    title: "Choose a profile name",
    detail: "Your progress needs a name to save on this device.",
  },
};

// A blocked page needs more than a one-line message: it has to say what is
// missing and offer the one action that fixes it. This keeps that copy in one
// place so the header banner and the page itself cannot drift apart.
export function playGateCopy(access) {
  if (!access || access.allowed) return null;
  const copy = GATE_COPY[access.reason] ?? {
    title: "Play is paused",
    detail: access.message,
  };
  return { ...copy, reason: access.reason ?? "", message: access.message };
}
