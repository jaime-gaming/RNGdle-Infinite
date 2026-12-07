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
      message: "Choose a profile name to save your progress on this device.",
    };
  if (localPlay && !userId) return { allowed: true, message: "" };
  if (!required) return { allowed: true, message: "" };
  if (!configured)
    return {
      allowed: false,
      reason: "sign-in-unavailable",
      message:
        "Online sign-in is taking a break. You can continue on this device.",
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
        "RNGdle Infinite needs an account to start rolling. Sign in or create one to keep your progress safe online.",
      reason: "account-required",
    };
  return { allowed: true, message: "" };
}

const GATE_COPY = {
  "account-required": {
    title: "Your next roll needs an account",
    detail:
      "Look around as much as you like: the Shop, Pass, Tasks and Badges are open while you decide.",
  },
  checking: {
    title: "Checking your account",
    detail: "Just a moment while we check your sign-in.",
  },
  "sign-in-unavailable": {
    title: "Sign-in is taking a break",
    detail:
      "You can keep playing on this device, or try signing in again later.",
  },
  "password-required": {
    title: "One more step for online play",
    detail:
      "Add a password to your Google sign-in, or sign out and play on this device.",
  },
  "two-factor-pending": {
    title: "Confirm your sign-in",
    detail: "Check your email for the sign-in link, then return here.",
  },
  "local-profile-required": {
    title: "Choose a profile name",
    detail: "Pick a name so your progress has a place on this device.",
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
