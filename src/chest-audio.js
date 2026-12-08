const MUTE_KEY = "rng-infinite-chest-muted-v1";

let sharedCtx = null;

function getContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === "suspended") sharedCtx.resume().catch(() => {});
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isChestAudioMuted() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage?.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setChestAudioMuted(muted) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {}
}

function playTone(
  ctx,
  {
    type = "triangle",
    freq = 440,
    endFreq = null,
    delay = 0,
    duration = 0.12,
    gain = 0.08,
  },
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), start);
  if (endFreq != null) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      start + duration,
    );
  }
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playChestSpin(index = 0, seasonal = false, muted = false) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const base = (seasonal ? 320 : 250) + index * 24;
  playTone(ctx, {
    type: seasonal ? "sine" : "triangle",
    freq: base,
    endFreq: base * 1.45,
    duration: 0.09,
    gain: 0.055,
  });
}

export function playChestDigitLock(
  revealedCount = 1,
  seasonal = false,
  muted = false,
) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const scale = seasonal
    ? [392, 440, 523.25, 587.33, 659.25, 783.99]
    : [329.63, 369.99, 415.3, 493.88, 554.37, 659.25];
  const note =
    scale[Math.max(0, Math.min(scale.length - 1, revealedCount - 1))];
  playTone(ctx, {
    type: "triangle",
    freq: note,
    duration: 0.14,
    gain: 0.075,
  });
  playTone(ctx, {
    type: "sine",
    freq: note * 2,
    delay: 0.015,
    duration: 0.1,
    gain: 0.03,
  });
}

const TIER_CHORDS = {
  common: [329.63, 392.0, 493.88],
  uncommon: [349.23, 440.0, 523.25],
  rare: [392.0, 493.88, 587.33, 783.99],
  epic: [440.0, 554.37, 659.25, 880.0],
  anomaly: [466.16, 587.33, 698.46, 932.33, 1174.66],
  mythic: [523.25, 659.25, 783.99, 1046.5, 1318.5],
  godly: [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0],
};

export function playChestReveal(
  tier = "common",
  seasonal = false,
  muted = false,
) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const chord = TIER_CHORDS[tier] ?? TIER_CHORDS.common;
  playTone(ctx, {
    type: "sine",
    freq: 130,
    endFreq: 68,
    duration: 0.24,
    gain: 0.09,
  });
  chord.forEach((freq, i) => {
    playTone(ctx, {
      type: seasonal && i % 2 === 1 ? "sine" : "triangle",
      freq,
      delay: 0.04 + i * 0.048,
      duration: 0.34 + i * 0.05,
      gain: 0.06,
    });
  });
}

export function playUpgradeTap(step = 1, upgradedTier = null, muted = false) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const thump = 150 + step * 32;
  playTone(ctx, {
    type: "triangle",
    freq: thump,
    endFreq: thump * 0.65,
    duration: 0.12,
    gain: 0.085,
  });
  playTone(ctx, {
    type: "sine",
    freq: 360 + step * 75,
    endFreq: 460 + step * 90,
    delay: 0.02,
    duration: 0.14,
    gain: 0.05,
  });
  if (upgradedTier === "rare") {
    [440, 554.37, 659.25, 880].forEach((freq, i) =>
      playTone(ctx, {
        type: "triangle",
        freq,
        delay: 0.06 + i * 0.05,
        duration: 0.3,
        gain: 0.075,
      }),
    );
  } else if (upgradedTier === "epic") {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) =>
      playTone(ctx, {
        type: "triangle",
        freq,
        delay: 0.05 + i * 0.045,
        duration: 0.38,
        gain: 0.08,
      }),
    );
  }
}

export function playUpgradeFinish(finalTier = "common", muted = false) {
  playChestReveal(finalTier, true, muted);
}
