import { gunzipSync, deflateSync, Inflate, strToU8, strFromU8 } from "fflate";

export const SAVE_VAULT_TAG = "rngvault4:";
export const V3_SAVE_VAULT_TAG = "rngvault3:";
export const PREVIOUS_SAVE_VAULT_TAG = "rngvault2:";
export const LEGACY_SAVE_VAULT_TAG = "rngvault1:";

export const MAX_SAVE_OUTPUT_BYTES = 24_000_000;
const MAX_PACKED_SAVE_CHARS = 2_000_000;
const MAX_HISTORY_ROWS = 100_000;
const MAX_DICT_ENTRIES = 50_000;
const MAX_AVATAR_BYTES = 2_000_000;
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
const V4_EXTRA_KEYS = [
  "pendingChest",
  "chestId",
  "openedAt",
  "slots",
  "revealed",
  "reward",
  "granted",
  "duplicateEP",
  "duplicateOf",
  "totalEP",
  "banked",
  "chests",
  "byTier",
  "walletMultiplier",
  "skills",
  "draws",
  "bpep",
  "passEP",
  "flywheel",
];

function buildKeyMaps(list) {
  const byName = new Map(
    [...new Set(list)].map((key, index) => [
      key,
      `${COMPACT_KEY_PREFIX}${index.toString(36)}`,
    ]),
  );
  const byCompact = new Map(
    [...byName].map(([name, compact]) => [compact, name]),
  );
  return { byName, byCompact };
}

const legacyKeys = buildKeyMaps(SAVE_KEYS);
const v4Keys = buildKeyMaps([...SAVE_KEYS, ...V4_EXTRA_KEYS]);
export const SAVE_COMPACT_KEY_NAMES = [...legacyKeys.byName.keys()];
export const SAVE_V4_KEY_NAMES = [...v4Keys.byName.keys()];

const TIERS = [
  "trash",
  "common",
  "uncommon",
  "rare",
  "epic",
  "anomaly",
  "mythic",
  "godly",
];
const TIER_INDEX = new Map(TIERS.map((tier, index) => [tier, index]));
const ROLL_ALLOWED_KEYS = new Set([
  "id",
  "type",
  "at",
  "number",
  "tier",
  "ep",
  "badges",
  "bpep",
  "passEP",
  "petBonus",
  "pet",
  "walletBonus",
  "walletMultiplier",
  "skills",
  "draws",
  "with",
  "source",
]);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DATA_URI_RE =
  /^(data:[a-z0-9.+-]+\/[a-z0-9.+-]+;base64,)([A-Za-z0-9+/=]+)$/;
const HEX = Array.from({ length: 256 }, (_, value) =>
  value.toString(16).padStart(2, "0"),
);

const OPT_BPEP = 1 << 0;
const OPT_PASS_EP = 1 << 1;
const OPT_PET_BONUS = 1 << 2;
const OPT_PET = 1 << 3;
const OPT_WALLET_BONUS = 1 << 4;
const OPT_WALLET_MULT = 1 << 5;
const OPT_SKILLS = 1 << 6;
const OPT_DRAWS = 1 << 7;
const OPT_WITH = 1 << 8;
const OPT_SOURCE = 1 << 9;

const FORBIDDEN_SAVE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_REMAP_DEPTH = 32;
const FAST_COMPRESSION_BYTES = 200_000;
const HIGH_COMPRESSION_THRESHOLD_CHARS = 800_000;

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

function remapSaveKeys(value, direction, maps = legacyKeys, depth = 0) {
  if (depth > MAX_REMAP_DEPTH)
    throw new Error("Save file nesting exceeds the supported limit.");
  if (Array.isArray(value))
    return value.map((entry) =>
      remapSaveKeys(entry, direction, maps, depth + 1),
    );
  if (!value || typeof value !== "object") return value;
  const remapped = Object.create(null);
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_SAVE_KEYS.has(key)) continue;
    let nextKey;
    if (direction === "compact")
      nextKey =
        maps.byName.get(key) ??
        (key.startsWith(COMPACT_KEY_PREFIX)
          ? `${COMPACT_KEY_PREFIX}${key}`
          : key);
    else if (key.startsWith(`${COMPACT_KEY_PREFIX}${COMPACT_KEY_PREFIX}`))
      nextKey = key.slice(COMPACT_KEY_PREFIX.length);
    else nextKey = maps.byCompact.get(key) ?? key;
    if (FORBIDDEN_SAVE_KEYS.has(nextKey)) continue;
    remapped[nextKey] = remapSaveKeys(entry, direction, maps, depth + 1);
  }
  return remapped;
}

class ByteWriter {
  constructor(initial = 1024) {
    this.buf = new Uint8Array(initial);
    this.len = 0;
  }
  grow(extra) {
    const need = this.len + extra;
    if (need <= this.buf.length) return;
    let next = this.buf.length;
    while (next < need) next *= 2;
    const copy = new Uint8Array(next);
    copy.set(this.buf.subarray(0, this.len));
    this.buf = copy;
  }
  u8(value) {
    this.grow(1);
    this.buf[this.len++] = value & 0xff;
  }
  bytes(arr) {
    this.grow(arr.length);
    this.buf.set(arr, this.len);
    this.len += arr.length;
  }
  varuint(value) {
    let v = typeof value === "bigint" ? value : BigInt(value);
    if (v < 0n) throw new Error("Negative varuint");
    while (v >= 0x80n) {
      this.u8(Number((v & 0x7fn) | 0x80n));
      v >>= 7n;
    }
    this.u8(Number(v));
  }
  varsint(value) {
    const v = BigInt(value);
    this.varuint(v >= 0n ? v << 1n : (-v << 1n) - 1n);
  }
  str(text) {
    const encoded = strToU8(text);
    this.varuint(encoded.length);
    this.bytes(encoded);
  }
  blob(arr) {
    this.varuint(arr.length);
    this.bytes(arr);
  }
  finish() {
    return this.buf.subarray(0, this.len);
  }
}

class ByteReader {
  constructor(buf) {
    this.buf = buf;
    this.pos = 0;
  }
  need(count) {
    if (count < 0 || this.pos + count > this.buf.length)
      throw new Error("Truncated save buffer.");
  }
  u8() {
    this.need(1);
    return this.buf[this.pos++];
  }
  slice(count) {
    this.need(count);
    const view = this.buf.subarray(this.pos, this.pos + count);
    this.pos += count;
    return view;
  }
  varuintBig() {
    let result = 0n;
    let shift = 0n;
    while (shift <= 63n) {
      const byte = this.u8();
      result |= BigInt(byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) return result;
      shift += 7n;
    }
    throw new Error("Varint overflow.");
  }
  varuint() {
    const big = this.varuintBig();
    if (big > BigInt(Number.MAX_SAFE_INTEGER))
      throw new Error("Integer exceeds safe range.");
    return Number(big);
  }
  varsint() {
    const u = this.varuintBig();
    const s = (u & 1n) === 0n ? u >> 1n : -((u + 1n) >> 1n);
    if (
      s < BigInt(Number.MIN_SAFE_INTEGER) ||
      s > BigInt(Number.MAX_SAFE_INTEGER)
    )
      throw new Error("Signed integer exceeds safe range.");
    return Number(s);
  }
  str(maxLen = MAX_SAVE_OUTPUT_BYTES) {
    const len = this.varuint();
    if (len > maxLen) throw new Error("String exceeds limit.");
    return strFromU8(this.slice(len));
  }
  blob(maxLen = MAX_SAVE_OUTPUT_BYTES) {
    const len = this.varuint();
    if (len > maxLen) throw new Error("Blob exceeds limit.");
    return this.slice(len);
  }
}

function writeBits(buf, bitPos, value, width) {
  for (let i = 0; i < width; i++) {
    if ((value >>> i) & 1) buf[(bitPos + i) >> 3] |= 1 << ((bitPos + i) & 7);
  }
  return bitPos + width;
}

function readBits(buf, bitPos, width) {
  let value = 0;
  for (let i = 0; i < width; i++) {
    if ((buf[(bitPos + i) >> 3] >>> ((bitPos + i) & 7)) & 1) value |= 1 << i;
  }
  return value;
}

function hexVal(code) {
  if (code >= 48 && code <= 57) return code - 48;
  return code - 87;
}

function uuidToBytes(uuid, target, offset) {
  let i = 0;
  for (let b = 0; b < 16; b++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) i++;
    target[offset + b] =
      (hexVal(uuid.charCodeAt(i)) << 4) | hexVal(uuid.charCodeAt(i + 1));
    i += 2;
  }
}

function bytesToUuid(buf, offset) {
  return (
    HEX[buf[offset]] +
    HEX[buf[offset + 1]] +
    HEX[buf[offset + 2]] +
    HEX[buf[offset + 3]] +
    "-" +
    HEX[buf[offset + 4]] +
    HEX[buf[offset + 5]] +
    "-" +
    HEX[buf[offset + 6]] +
    HEX[buf[offset + 7]] +
    "-" +
    HEX[buf[offset + 8]] +
    HEX[buf[offset + 9]] +
    "-" +
    HEX[buf[offset + 10]] +
    HEX[buf[offset + 11]] +
    HEX[buf[offset + 12]] +
    HEX[buf[offset + 13]] +
    HEX[buf[offset + 14]] +
    HEX[buf[offset + 15]]
  );
}

function isNonNegSafeInt(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isPackableRoll(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
  if (entry.type !== "roll") return false;
  if (typeof entry.id !== "string") return false;
  if (!Number.isSafeInteger(entry.at)) return false;
  if (
    !Number.isInteger(entry.number) ||
    entry.number < 0 ||
    entry.number > 1_000_000
  )
    return false;
  if (!TIER_INDEX.has(entry.tier)) return false;
  if (!isNonNegSafeInt(entry.ep)) return false;
  if (
    !Array.isArray(entry.badges) ||
    !entry.badges.every((b) => typeof b === "string")
  )
    return false;
  const keys = Object.keys(entry);
  for (const key of keys) {
    if (!ROLL_ALLOWED_KEYS.has(key)) return false;
  }
  if ("bpep" in entry && !isNonNegSafeInt(entry.bpep)) return false;
  if ("passEP" in entry && !isNonNegSafeInt(entry.passEP)) return false;
  if ("petBonus" in entry && !isNonNegSafeInt(entry.petBonus)) return false;
  if ("pet" in entry && typeof entry.pet !== "string") return false;
  if ("walletBonus" in entry && !isNonNegSafeInt(entry.walletBonus))
    return false;
  if (
    "walletMultiplier" in entry &&
    (typeof entry.walletMultiplier !== "number" ||
      !Number.isFinite(entry.walletMultiplier))
  )
    return false;
  if (
    "skills" in entry &&
    (!Array.isArray(entry.skills) ||
      !entry.skills.every((s) => typeof s === "string"))
  )
    return false;
  if ("draws" in entry && !isNonNegSafeInt(entry.draws)) return false;
  if ("with" in entry && typeof entry.with !== "string") return false;
  if ("source" in entry && typeof entry.source !== "string") return false;
  return true;
}

function tryExtractAvatar(avatar) {
  if (typeof avatar !== "string" || avatar.length < 128) return null;
  const match = DATA_URI_RE.exec(avatar);
  if (!match) return null;
  const prefix = match[1];
  const body = match[2];
  const eqIndex = body.indexOf("=");
  const bodyEnd =
    eqIndex === -1
      ? Math.floor(body.length / 4) * 4
      : Math.floor(eqIndex / 4) * 4;
  if (bodyEnd < 64) return null;
  const chunk = body.slice(0, bodyEnd);
  const tail = body.slice(bodyEnd);
  try {
    const raw = fromBase64(chunk);
    if (toBase64(raw) !== chunk) return null;
    return { prefix, tail, raw };
  } catch {
    return null;
  }
}

function encodeHistoryColumnar(writer, history) {
  const rowCount = history.length;
  writer.varuint(rowCount);

  const kindBits = new Uint8Array(Math.ceil(rowCount / 8));
  const rolls = [];
  const fallbacks = [];
  for (let i = 0; i < rowCount; i++) {
    const entry = history[i];
    if (isPackableRoll(entry)) {
      kindBits[i >> 3] |= 1 << (i & 7);
      rolls.push(entry);
    } else {
      fallbacks.push(entry);
    }
  }

  const keyOrders = [];
  const keyOrderMap = new Map();
  const strDict = [];
  const strMap = new Map();
  const internStr = (text) => {
    const existing = strMap.get(text);
    if (existing !== undefined) return existing;
    const next = strDict.length;
    strDict.push(text);
    strMap.set(text, next);
    return next;
  };
  const internOrder = (keys) => {
    const sig = keys.join(",");
    const existing = keyOrderMap.get(sig);
    if (existing !== undefined) return existing;
    const next = keyOrders.length;
    keyOrders.push(keys);
    keyOrderMap.set(sig, next);
    return next;
  };

  const rollCount = rolls.length;
  const idKindBits = new Uint8Array(Math.ceil(rollCount / 8));
  const uuidList = [];
  const otherIdWriter = new ByteWriter(64);
  const orderWriter = new ByteWriter(Math.max(16, rollCount));
  const atWriter = new ByteWriter(Math.max(16, rollCount * 2));
  const numBits = new Uint8Array(Math.ceil((rollCount * 20) / 8));
  const tierBits = new Uint8Array(Math.ceil((rollCount * 3) / 8));
  const epWriter = new ByteWriter(Math.max(16, rollCount * 2));
  const badgeWriter = new ByteWriter(Math.max(16, rollCount * 2));
  const optMaskWriter = new ByteWriter(Math.max(16, rollCount));
  const optDataWriter = new ByteWriter(64);

  let prevAt = 0;
  let numBitPos = 0;
  let tierBitPos = 0;
  for (let i = 0; i < rollCount; i++) {
    const e = rolls[i];
    if (UUID_RE.test(e.id)) {
      idKindBits[i >> 3] |= 1 << (i & 7);
      uuidList.push(e.id);
    } else {
      otherIdWriter.str(e.id);
    }
    orderWriter.varuint(internOrder(Object.keys(e)));
    atWriter.varsint(e.at - prevAt);
    prevAt = e.at;
    numBitPos = writeBits(numBits, numBitPos, e.number, 20);
    tierBitPos = writeBits(tierBits, tierBitPos, TIER_INDEX.get(e.tier), 3);
    epWriter.varuint(e.ep);
    badgeWriter.varuint(e.badges.length);
    for (let b = 0; b < e.badges.length; b++)
      badgeWriter.varuint(internStr(e.badges[b]));

    let mask = 0;
    if ("bpep" in e) {
      mask |= OPT_BPEP;
      optDataWriter.varuint(e.bpep);
    }
    if ("passEP" in e) {
      mask |= OPT_PASS_EP;
      optDataWriter.varuint(e.passEP);
    }
    if ("petBonus" in e) {
      mask |= OPT_PET_BONUS;
      optDataWriter.varuint(e.petBonus);
    }
    if ("pet" in e) {
      mask |= OPT_PET;
      optDataWriter.varuint(internStr(e.pet));
    }
    if ("walletBonus" in e) {
      mask |= OPT_WALLET_BONUS;
      optDataWriter.varuint(e.walletBonus);
    }
    if ("walletMultiplier" in e) {
      mask |= OPT_WALLET_MULT;
      optDataWriter.varuint(internStr(JSON.stringify(e.walletMultiplier)));
    }
    if ("skills" in e) {
      mask |= OPT_SKILLS;
      optDataWriter.varuint(e.skills.length);
      for (let s = 0; s < e.skills.length; s++)
        optDataWriter.varuint(internStr(e.skills[s]));
    }
    if ("draws" in e) {
      mask |= OPT_DRAWS;
      optDataWriter.varuint(e.draws);
    }
    if ("with" in e) {
      mask |= OPT_WITH;
      if (UUID_RE.test(e.with)) {
        optDataWriter.u8(1);
        const u = new Uint8Array(16);
        uuidToBytes(e.with, u, 0);
        optDataWriter.bytes(u);
      } else {
        optDataWriter.u8(0);
        optDataWriter.str(e.with);
      }
    }
    if ("source" in e) {
      mask |= OPT_SOURCE;
      optDataWriter.varuint(internStr(e.source));
    }
    optMaskWriter.varuint(mask);
  }

  const uuidBuf = new Uint8Array(uuidList.length * 16);
  for (let i = 0; i < uuidList.length; i++)
    uuidToBytes(uuidList[i], uuidBuf, i * 16);

  writer.varuint(keyOrders.length);
  for (const order of keyOrders) writer.str(order.join(","));

  writer.varuint(strDict.length);
  for (const text of strDict) writer.str(text);

  writer.bytes(kindBits);
  writer.varuint(rollCount);
  writer.bytes(idKindBits);
  writer.varuint(uuidList.length);
  writer.bytes(uuidBuf);
  writer.blob(otherIdWriter.finish());
  writer.blob(orderWriter.finish());
  writer.blob(atWriter.finish());
  writer.bytes(numBits);
  writer.bytes(tierBits);
  writer.blob(epWriter.finish());
  writer.blob(badgeWriter.finish());
  writer.blob(optMaskWriter.finish());
  writer.blob(optDataWriter.finish());

  const fallbackJson = fallbacks.length
    ? strToU8(JSON.stringify(remapSaveKeys(fallbacks, "compact", v4Keys)))
    : new Uint8Array(0);
  writer.blob(fallbackJson);
}

function decodeHistoryColumnar(reader) {
  const rowCount = reader.varuint();
  if (rowCount > MAX_HISTORY_ROWS)
    throw new Error("History entry count exceeds limit.");

  const keyOrderCount = reader.varuint();
  if (keyOrderCount > MAX_DICT_ENTRIES)
    throw new Error("Key order dictionary exceeds limit.");
  const keyOrders = new Array(keyOrderCount);
  for (let i = 0; i < keyOrderCount; i++) {
    const keys = reader.str(512).split(",");
    for (const key of keys) {
      if (!ROLL_ALLOWED_KEYS.has(key)) throw new Error("Invalid roll key.");
    }
    keyOrders[i] = keys;
  }

  const strCount = reader.varuint();
  if (strCount > MAX_DICT_ENTRIES)
    throw new Error("String dictionary exceeds limit.");
  const strDict = new Array(strCount);
  for (let i = 0; i < strCount; i++) strDict[i] = reader.str(4096);
  const getStr = (index) => {
    if (index >= strDict.length)
      throw new Error("Invalid dictionary reference.");
    return strDict[index];
  };

  const kindBits = reader.slice(Math.ceil(rowCount / 8));
  const rollCount = reader.varuint();
  if (rollCount > rowCount) throw new Error("Invalid roll count.");
  const idKindBits = reader.slice(Math.ceil(rollCount / 8));
  const uuidCount = reader.varuint();
  if (uuidCount > rollCount) throw new Error("Invalid UUID count.");
  const uuidBuf = reader.slice(uuidCount * 16);
  const otherIds = new ByteReader(reader.blob());
  const orders = new ByteReader(reader.blob());
  const atReader = new ByteReader(reader.blob());
  const numBits = reader.slice(Math.ceil((rollCount * 20) / 8));
  const tierBits = reader.slice(Math.ceil((rollCount * 3) / 8));
  const epReader = new ByteReader(reader.blob());
  const badgeReader = new ByteReader(reader.blob());
  const optMaskReader = new ByteReader(reader.blob());
  const optDataReader = new ByteReader(reader.blob());
  const fallbackBytes = reader.blob();
  const fallbacks = fallbackBytes.length
    ? remapSaveKeys(JSON.parse(strFromU8(fallbackBytes)), "expand", v4Keys)
    : [];
  if (!Array.isArray(fallbacks) || fallbacks.length !== rowCount - rollCount)
    throw new Error("Fallback row count mismatch.");

  const history = new Array(rowCount);
  let rollIdx = 0;
  let uuidIdx = 0;
  let fbIdx = 0;
  let prevAt = 0;
  let numBitPos = 0;
  let tierBitPos = 0;

  for (let i = 0; i < rowCount; i++) {
    const isRoll = (kindBits[i >> 3] >>> (i & 7)) & 1;
    if (!isRoll) {
      history[i] = fallbacks[fbIdx++];
      continue;
    }
    const isUuid = (idKindBits[rollIdx >> 3] >>> (rollIdx & 7)) & 1;
    let id;
    if (isUuid) {
      if (uuidIdx >= uuidCount) throw new Error("UUID index overflow.");
      id = bytesToUuid(uuidBuf, uuidIdx * 16);
      uuidIdx++;
    } else {
      id = otherIds.str(1024);
    }
    const orderIdx = orders.varuint();
    if (orderIdx >= keyOrders.length) throw new Error("Invalid key order.");
    const order = keyOrders[orderIdx];
    const at = prevAt + atReader.varsint();
    prevAt = at;
    const number = readBits(numBits, numBitPos, 20);
    numBitPos += 20;
    const tierIndex = readBits(tierBits, tierBitPos, 3);
    tierBitPos += 3;
    const tier = TIERS[tierIndex];
    const ep = epReader.varuint();
    const badgeCount = badgeReader.varuint();
    if (badgeCount > 512) throw new Error("Badge list exceeds limit.");
    const badges = new Array(badgeCount);
    for (let b = 0; b < badgeCount; b++)
      badges[b] = getStr(badgeReader.varuint());

    const mask = optMaskReader.varuint();
    const vals = Object.create(null);
    vals.id = id;
    vals.type = "roll";
    vals.at = at;
    vals.number = number;
    vals.tier = tier;
    vals.ep = ep;
    vals.badges = badges;
    if (mask & OPT_BPEP) vals.bpep = optDataReader.varuint();
    if (mask & OPT_PASS_EP) vals.passEP = optDataReader.varuint();
    if (mask & OPT_PET_BONUS) vals.petBonus = optDataReader.varuint();
    if (mask & OPT_PET) vals.pet = getStr(optDataReader.varuint());
    if (mask & OPT_WALLET_BONUS) vals.walletBonus = optDataReader.varuint();
    if (mask & OPT_WALLET_MULT)
      vals.walletMultiplier = Number(getStr(optDataReader.varuint()));
    if (mask & OPT_SKILLS) {
      const skillCount = optDataReader.varuint();
      if (skillCount > 64) throw new Error("Skills list exceeds limit.");
      const skills = new Array(skillCount);
      for (let s = 0; s < skillCount; s++)
        skills[s] = getStr(optDataReader.varuint());
      vals.skills = skills;
    }
    if (mask & OPT_DRAWS) vals.draws = optDataReader.varuint();
    if (mask & OPT_WITH) {
      const kind = optDataReader.u8();
      vals.with =
        kind === 1
          ? bytesToUuid(optDataReader.slice(16), 0)
          : optDataReader.str(1024);
    }
    if (mask & OPT_SOURCE) vals.source = getStr(optDataReader.varuint());

    const row = Object.create(null);
    for (let k = 0; k < order.length; k++) {
      const key = order[k];
      if (key in vals) row[key] = vals[key];
    }
    history[i] = row;
    rollIdx++;
  }
  return history;
}

function inflateBounded(compressed) {
  const chunks = [];
  let total = 0;
  let overflow = false;
  const stream = new Inflate((chunk) => {
    if (overflow) return;
    total += chunk.length;
    if (total > MAX_SAVE_OUTPUT_BYTES) {
      overflow = true;
      return;
    }
    chunks.push(chunk.slice());
  });
  stream.push(compressed, true);
  if (overflow) return null;
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

function buildV4Payload(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return strToU8(`R${raw}`);
    if (JSON.stringify(parsed) !== raw) return strToU8(`R${raw}`);

    const hasHistory =
      Array.isArray(parsed.history) && parsed.history.length > 0;
    const avatarInfo =
      parsed.profile &&
      typeof parsed.profile === "object" &&
      !Array.isArray(parsed.profile)
        ? tryExtractAvatar(parsed.profile.avatar)
        : null;

    if (!hasHistory && !avatarInfo) {
      return strToU8(
        `J${JSON.stringify(remapSaveKeys(parsed, "compact", v4Keys))}`,
      );
    }

    const head = Object.create(null);
    for (const [key, value] of Object.entries(parsed)) {
      if (FORBIDDEN_SAVE_KEYS.has(key)) continue;
      if (key === "history" && hasHistory) {
        head[key] = null;
      } else if (key === "profile" && avatarInfo) {
        const profileClone = Object.create(null);
        for (const [pk, pv] of Object.entries(value)) {
          if (FORBIDDEN_SAVE_KEYS.has(pk)) continue;
          profileClone[pk] = pk === "avatar" ? null : pv;
        }
        head[key] = profileClone;
      } else {
        head[key] = value;
      }
    }

    const writer = new ByteWriter(
      Math.max(
        1024,
        (avatarInfo?.raw.length ?? 0) + (parsed.history?.length ?? 0) * 28,
      ),
    );
    writer.u8(0x42);
    const flags = (avatarInfo ? 1 : 0) | (hasHistory ? 2 : 0);
    writer.u8(flags);
    writer.blob(
      strToU8(JSON.stringify(remapSaveKeys(head, "compact", v4Keys))),
    );
    if (avatarInfo) {
      writer.str(avatarInfo.prefix);
      writer.str(avatarInfo.tail);
      writer.blob(avatarInfo.raw);
    }
    if (hasHistory) {
      encodeHistoryColumnar(writer, parsed.history);
    }
    return writer.finish();
  } catch {
    return strToU8(`R${raw}`);
  }
}

function unpackV4Save(encoded) {
  const compressed = fromBase85(encoded);
  if (!compressed) return "";
  const bytes = inflateBounded(compressed);
  if (!bytes || !bytes.length) return "";
  const mode = bytes[0];
  if (mode === 0x52) {
    const raw = strFromU8(bytes.subarray(1));
    return raw.length <= MAX_SAVE_OUTPUT_BYTES ? raw : "";
  }
  if (mode === 0x4a) {
    const raw = JSON.stringify(
      remapSaveKeys(JSON.parse(strFromU8(bytes.subarray(1))), "expand", v4Keys),
    );
    return raw.length <= MAX_SAVE_OUTPUT_BYTES ? raw : "";
  }
  if (mode !== 0x42) return "";
  const reader = new ByteReader(bytes);
  reader.u8();
  const flags = reader.u8();
  const headBytes = reader.blob();
  const head = remapSaveKeys(
    JSON.parse(strFromU8(headBytes)),
    "expand",
    v4Keys,
  );
  if (!head || typeof head !== "object" || Array.isArray(head)) return "";
  if (flags & 1) {
    const prefix = reader.str(128);
    const tail = reader.str(16);
    const rawAvatar = reader.blob(MAX_AVATAR_BYTES);
    if (!head.profile || typeof head.profile !== "object") return "";
    head.profile.avatar = `${prefix}${toBase64(rawAvatar)}${tail}`;
  }
  if (flags & 2) {
    head.history = decodeHistoryColumnar(reader);
  }
  const raw = JSON.stringify(head);
  return raw.length <= MAX_SAVE_OUTPUT_BYTES ? raw : "";
}

function unpackLegacyGzipSave(encoded, compact, decode = fromBase64) {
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
      remapSaveKeys(JSON.parse(payload.slice(1)), "expand", legacyKeys),
    );
    return raw.length <= MAX_SAVE_OUTPUT_BYTES ? raw : "";
  } catch {
    return "";
  }
}

export function packVaultSave(raw, { level: requestedLevel } = {}) {
  if (typeof raw !== "string" || !raw) return "";
  try {
    const input = buildV4Payload(raw);
    const explicitLevel =
      Number.isInteger(requestedLevel) &&
      requestedLevel >= 1 &&
      requestedLevel <= 9;
    const level = explicitLevel
      ? requestedLevel
      : input.length >= FAST_COMPRESSION_BYTES
        ? 4
        : 6;
    let packed = `${SAVE_VAULT_TAG}${toBase85(deflateSync(input, { level }))}`;
    if (
      !explicitLevel &&
      level < 9 &&
      packed.length > HIGH_COMPRESSION_THRESHOLD_CHARS
    ) {
      const tighter = `${SAVE_VAULT_TAG}${toBase85(deflateSync(input, { level: 9 }))}`;
      if (tighter.length < packed.length) packed = tighter;
    }
    return packed;
  } catch {
    return raw;
  }
}

export function unpackVaultSave(packed) {
  if (typeof packed !== "string" || !packed) return "";
  if (packed.startsWith(SAVE_VAULT_TAG)) {
    if (packed.length > MAX_PACKED_SAVE_CHARS) return "";
    try {
      return unpackV4Save(packed.slice(SAVE_VAULT_TAG.length));
    } catch {
      return "";
    }
  }
  if (packed.startsWith(V3_SAVE_VAULT_TAG)) {
    if (packed.length > MAX_PACKED_SAVE_CHARS) return "";
    try {
      return unpackLegacyGzipSave(
        packed.slice(V3_SAVE_VAULT_TAG.length),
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
      return unpackLegacyGzipSave(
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
      return unpackLegacyGzipSave(
        packed.slice(LEGACY_SAVE_VAULT_TAG.length),
        false,
      );
    } catch {
      return "";
    }
  }
  return packed.length <= MAX_SAVE_OUTPUT_BYTES ? packed : "";
}
