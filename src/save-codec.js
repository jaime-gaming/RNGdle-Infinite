import { gzipSync, gunzipSync, strToU8, strFromU8 } from "fflate";

export const SAVE_VAULT_TAG = "rngvault3:";
export const PREVIOUS_SAVE_VAULT_TAG = "rngvault2:";
export const LEGACY_SAVE_VAULT_TAG = "rngvault1:";

export const MAX_SAVE_OUTPUT_BYTES = 10_000_000;
const MAX_PACKED_SAVE_CHARS = 2_000_000;
const COMPACT_KEY_PREFIX = "~";
const BASE85_ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#";
const BASE85_VALUES = new Int16Array(128).fill(-1);
for (let index = 0; index < BASE85_ALPHABET.length; index++)
  BASE85_VALUES[BASE85_ALPHABET.charCodeAt(index)] = index;
const SAVE_KEYS = [
  "id",
  "type",
  "at",
  "number",
  "tier",
  "ep",
  "badges",
  "source",
  "productId",
  "name",
  "petBonus",
  "walletBonus",
  "boostId",
  "minutes",
  "until",
  "level",
  "track",
  "seasonId",
  "xp",
  "claimed",
  "premium",
  "active",
  "charges",
  "boughtAt",
  "reason",
  "owner",
  "createdAt",
];
const compactKeyByName = new Map(
  [...new Set(SAVE_KEYS)].map((key, index) => [
    key,
    `${COMPACT_KEY_PREFIX}${index.toString(36)}`,
  ]),
);
const saveNameByCompactKey = new Map(
  [...compactKeyByName].map(([name, compact]) => [compact, name]),
);
export const SAVE_COMPACT_KEY_NAMES = [...compactKeyByName.keys()];

function toBase64(bytes) {
  let binary = "";

  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return globalThis.btoa(binary);
}

function fromBase64(text) {
  const binary = globalThis.atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toBase85(bytes) {
  let data = "";
  for (let offset = 0; offset < bytes.length; offset += 4) {
    let value = 0;
    for (let index = 0; index < 4; index++)
      value = value * 256 + (bytes[offset + index] ?? 0);
    let block = "";
    for (let index = 0; index < 5; index++) {
      block = BASE85_ALPHABET[value % 85] + block;
      value = Math.floor(value / 85);
    }
    data += block;
  }
  return `${bytes.length.toString(36)}:${data}`;
}

function fromBase85(text) {
  const separator = text.indexOf(":");
  if (separator < 1) return null;
  const lengthText = text.slice(0, separator);
  if (!/^[0-9a-z]+$/.test(lengthText)) return null;
  const byteLength = Number.parseInt(lengthText, 36);
  if (
    !Number.isSafeInteger(byteLength) ||
    byteLength < 1 ||
    byteLength > MAX_PACKED_SAVE_CHARS
  )
    return null;
  const data = text.slice(separator + 1);
  const blockCount = Math.ceil(byteLength / 4);
  if (data.length !== blockCount * 5) return null;
  const output = new Uint8Array(blockCount * 4);
  for (let offset = 0; offset < data.length; offset += 5) {
    let value = 0;
    for (let index = 0; index < 5; index++) {
      const code = data.charCodeAt(offset + index);
      if (code >= BASE85_VALUES.length || BASE85_VALUES[code] < 0) return null;
      value = value * 85 + BASE85_VALUES[code];
      if (value > 0xffffffff) return null;
    }
    const target = (offset / 5) * 4;
    output[target] = Math.floor(value / 0x1000000);
    output[target + 1] = Math.floor(value / 0x10000) & 0xff;
    output[target + 2] = Math.floor(value / 0x100) & 0xff;
    output[target + 3] = value & 0xff;
  }
  return output.subarray(0, byteLength);
}

const FORBIDDEN_SAVE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_REMAP_DEPTH = 32;

function remapSaveKeys(value, direction, depth = 0) {
  if (depth > MAX_REMAP_DEPTH)
    throw new Error("Save file nesting exceeds the supported limit.");
  if (Array.isArray(value))
    return value.map((entry) => remapSaveKeys(entry, direction, depth + 1));
  if (!value || typeof value !== "object") return value;
  const remapped = Object.create(null);
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_SAVE_KEYS.has(key)) continue;
    let nextKey;
    if (direction === "compact")
      nextKey =
        compactKeyByName.get(key) ??
        (key.startsWith(COMPACT_KEY_PREFIX)
          ? `${COMPACT_KEY_PREFIX}${key}`
          : key);
    else if (key.startsWith(`${COMPACT_KEY_PREFIX}${COMPACT_KEY_PREFIX}`))
      nextKey = key.slice(COMPACT_KEY_PREFIX.length);
    else nextKey = saveNameByCompactKey.get(key) ?? key;
    if (FORBIDDEN_SAVE_KEYS.has(nextKey)) continue;
    remapped[nextKey] = remapSaveKeys(entry, direction, depth + 1);
  }
  return remapped;
}

function compactSavePayload(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return { mode: "R", raw };
    if (JSON.stringify(parsed) !== raw) return { mode: "R", raw };
    return { mode: "J", raw: JSON.stringify(remapSaveKeys(parsed, "compact")) };
  } catch {
    return { mode: "R", raw };
  }
}

function unpackCompressedSave(encoded, compact, decode = fromBase64) {
  const compressed = decode(encoded);
  if (!compressed) return "";
  const bytes = gunzipSync(compressed, {
    out: new Uint8Array(MAX_SAVE_OUTPUT_BYTES + 1),
  });
  if (bytes.length > MAX_SAVE_OUTPUT_BYTES) return "";
  const payload = strFromU8(bytes);
  if (!compact) return payload;
  if (!payload) return "";
  if (payload[0] === "R") {
    const raw = payload.slice(1);
    return raw.length <= MAX_SAVE_OUTPUT_BYTES ? raw : "";
  }
  if (payload[0] !== "J") return "";
  try {
    const raw = JSON.stringify(
      remapSaveKeys(JSON.parse(payload.slice(1)), "expand"),
    );
    return raw.length <= MAX_SAVE_OUTPUT_BYTES ? raw : "";
  } catch {
    return "";
  }
}

const FAST_COMPRESSION_BYTES = 200_000;

export function packVaultSave(raw, { level: requestedLevel } = {}) {
  if (typeof raw !== "string" || !raw) return "";
  try {
    const payload = compactSavePayload(raw);
    const input = strToU8(`${payload.mode}${payload.raw}`);
    const level =
      Number.isInteger(requestedLevel) &&
      requestedLevel >= 1 &&
      requestedLevel <= 9
        ? requestedLevel
        : input.length >= FAST_COMPRESSION_BYTES
          ? 4
          : 6;
    return `${SAVE_VAULT_TAG}${toBase85(gzipSync(input, { level }))}`;
  } catch {
    return raw;
  }
}

export function unpackVaultSave(packed) {
  if (typeof packed !== "string" || !packed) return "";
  if (packed.startsWith(SAVE_VAULT_TAG)) {
    if (packed.length > MAX_PACKED_SAVE_CHARS) return "";
    try {
      return unpackCompressedSave(
        packed.slice(SAVE_VAULT_TAG.length),
        true,
        fromBase85,
      );
    } catch {
      return "";
    }
  }
  if (packed.startsWith(PREVIOUS_SAVE_VAULT_TAG)) {
    if (packed.length > MAX_PACKED_SAVE_CHARS) return "";
    try {
      return unpackCompressedSave(
        packed.slice(PREVIOUS_SAVE_VAULT_TAG.length),
        true,
      );
    } catch {
      return "";
    }
  }
  if (packed.startsWith(LEGACY_SAVE_VAULT_TAG)) {
    if (packed.length > MAX_PACKED_SAVE_CHARS) return "";
    try {
      return unpackCompressedSave(
        packed.slice(LEGACY_SAVE_VAULT_TAG.length),
        false,
      );
    } catch {
      return "";
    }
  }
  return packed.length <= MAX_SAVE_OUTPUT_BYTES ? packed : "";
}
