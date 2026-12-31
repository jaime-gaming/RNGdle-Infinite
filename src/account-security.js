import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { firestoreDb } from "./firebase.js";

const ACCOUNT_SECURITY_COLLECTION = "account_security";
const DEVICE_ID_KEY = "rng-infinite-device-id-v1";
export const MAX_TRUSTED_DEVICES = 12;

const DEVICE_ID_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function isValidUserId(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 128 &&
    !/[\u0000-\u001f\u007f/]/.test(value)
  );
}

function isValidDeviceId(value) {
  return typeof value === "string" && DEVICE_ID_PATTERN.test(value);
}

function randomId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
    return `dev-${hex}`;
  }
  throw new Error("Secure random generator is required for device IDs.");
}

export function deviceId(storage = globalThis.localStorage) {
  try {
    const existing = storage.getItem(DEVICE_ID_KEY);
    if (isValidDeviceId(existing)) return existing;
    const next = randomId();
    storage.setItem(DEVICE_ID_KEY, next);
    return next;
  } catch {
    return randomId();
  }
}

export function trustedDeviceIds(data) {
  const list = Array.isArray(data?.trusted_devices) ? data.trusted_devices : [];
  return [...new Set(list.filter(isValidDeviceId))].slice(
    0,
    MAX_TRUSTED_DEVICES,
  );
}

export function isTrustedDevice(data, id) {
  return isValidDeviceId(id) && trustedDeviceIds(data).includes(id);
}

function securityRef(userId) {
  return doc(firestoreDb, ACCOUNT_SECURITY_COLLECTION, userId);
}

export async function readAccountSecurity(userId) {
  if (!firestoreDb || !isValidUserId(userId))
    return { enabled: false, trustedDevices: [] };
  const snapshot = await getDoc(securityRef(userId));
  const data = snapshot.exists() ? snapshot.data() : null;
  return {
    enabled: data?.two_factor_enabled === true,
    trustedDevices: trustedDeviceIds(data),
  };
}

async function writeSecurity(userId, patch) {
  await setDoc(
    securityRef(userId),
    { ...patch, updated_at: serverTimestamp() },
    { merge: true },
  );
}

export async function setTwoFactorEnabled(userId, enabled) {
  if (!firestoreDb || !isValidUserId(userId))
    return { ok: false, message: "Online sign-in is unavailable right now." };
  try {
    await writeSecurity(userId, { two_factor_enabled: enabled === true });
    return { ok: true, enabled: enabled === true };
  } catch (error) {
    return {
      ok: false,
      message:
        error?.code === "permission-denied"
          ? "Security settings could not be saved. Check that the latest Firestore rules are deployed."
          : "Security settings could not be saved. Try again.",
    };
  }
}

export async function trustDevice(userId, id = deviceId()) {
  if (!firestoreDb || !isValidUserId(userId) || !isValidDeviceId(id))
    return { ok: false, message: "Online sign-in is unavailable right now." };
  try {
    const current = await readAccountSecurity(userId);
    const next = [
      ...current.trustedDevices.filter((device) => device !== id),
      id,
    ].slice(-MAX_TRUSTED_DEVICES);
    await writeSecurity(userId, { trusted_devices: next });
    return { ok: true, trustedDevices: next };
  } catch {
    return {
      ok: false,
      message: "This device could not be remembered. Try again.",
    };
  }
}

export async function forgetDevice(userId, id) {
  if (!firestoreDb || !isValidUserId(userId) || !isValidDeviceId(id))
    return { ok: false, message: "Online sign-in is unavailable right now." };
  try {
    const current = await readAccountSecurity(userId);
    const next = current.trustedDevices.filter((device) => device !== id);
    await writeSecurity(userId, { trusted_devices: next });
    return { ok: true, trustedDevices: next };
  } catch {
    return { ok: false, message: "That device could not be removed." };
  }
}
