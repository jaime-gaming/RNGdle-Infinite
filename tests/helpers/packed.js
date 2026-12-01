import fs from "node:fs";
import { SAVE_COMPACT_KEY_NAMES } from "../../src/save-codec.js";

const fflateUmd = fs.readFileSync(
  new URL("../../node_modules/fflate/umd/index.js", import.meta.url),
  "utf8",
);

export async function installPackedSaveDecoder(page) {
  await page.addInitScript({ content: fflateUmd });
  await page.addInitScript((keyNames) => {
    const currentTag = "rngvault3:",
      previousTag = "rngvault2:",
      legacyTag = "rngvault1:",
      marker = "~",
      alphabet =
        "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#";
    const values = new Int16Array(128).fill(-1);
    for (let index = 0; index < alphabet.length; index++)
      values[alphabet.charCodeAt(index)] = index;
    const names = new Map(
      keyNames.map((name, index) => [`${marker}${index.toString(36)}`, name]),
    );
    const expand = (value) => {
      if (Array.isArray(value)) return value.map(expand);
      if (!value || typeof value !== "object") return value;
      return Object.fromEntries(
        Object.entries(value).map(([key, entry]) => {
          const decoded = key.startsWith(`${marker}${marker}`)
            ? key.slice(marker.length)
            : (names.get(key) ?? key);
          return [decoded, expand(entry)];
        }),
      );
    };
    const decode85 = (text) => {
      const separator = text.indexOf(":");
      if (separator < 1) return null;
      const lengthText = text.slice(0, separator);
      if (!/^[0-9a-z]+$/.test(lengthText)) return null;
      const length = Number.parseInt(lengthText, 36);
      if (!Number.isSafeInteger(length) || length < 1 || length > 2_000_000)
        return null;
      const encoded = text.slice(separator + 1);
      const blocks = Math.ceil(length / 4);
      if (encoded.length !== blocks * 5) return null;
      const bytes = new Uint8Array(blocks * 4);
      for (let offset = 0; offset < encoded.length; offset += 5) {
        let value = 0;
        for (let index = 0; index < 5; index++) {
          const code = encoded.charCodeAt(offset + index);
          if (code >= values.length || values[code] < 0) return null;
          value = value * 85 + values[code];
          if (value > 0xffffffff) return null;
        }
        const target = (offset / 5) * 4;
        bytes[target] = Math.floor(value / 0x1000000);
        bytes[target + 1] = Math.floor(value / 0x10000) & 255;
        bytes[target + 2] = Math.floor(value / 0x100) & 255;
        bytes[target + 3] = value & 255;
      }
      return bytes.subarray(0, length);
    };
    window.decodePackedSave = (value) => {
      if (typeof value !== "string") return value;
      const current = value.startsWith(currentTag);
      const compact = current || value.startsWith(previousTag);
      const tag = current
        ? currentTag
        : compact
          ? previousTag
          : value.startsWith(legacyTag)
            ? legacyTag
            : "";
      if (!tag) return value;
      let bytes;
      if (current) bytes = decode85(value.slice(tag.length));
      else {
        const binary = atob(value.slice(tag.length));
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1)
          bytes[i] = binary.charCodeAt(i);
      }
      if (!bytes) return "";
      const raw = window.fflate.strFromU8(window.fflate.gunzipSync(bytes));
      if (!compact) return raw;
      if (raw[0] === "R") return raw.slice(1);
      if (raw[0] !== "J") return "";
      return JSON.stringify(expand(JSON.parse(raw.slice(1))));
    };
  }, SAVE_COMPACT_KEY_NAMES);
}
