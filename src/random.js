import { POPULATION } from "./probability.js";

export function randomInt(max, cryptoProvider = globalThis.crypto) {
  if (!Number.isSafeInteger(max) || max < 1 || max > 0x100000000)
    throw new RangeError("Random bound out of range.");
  if (max === 1) return 0;
  if (!cryptoProvider?.getRandomValues)
    throw new Error("Secure randomness is unavailable in this browser.");
  const limit = Math.floor(0x100000000 / max) * max;
  const word = new Uint32Array(1);
  do {
    cryptoProvider.getRandomValues(word);
  } while (word[0] >= limit);
  return word[0] % max;
}

export function randomNumber(cryptoProvider = globalThis.crypto) {
  return randomInt(POPULATION, cryptoProvider);
}

export function randomUnit(cryptoProvider = globalThis.crypto) {
  if (!cryptoProvider?.getRandomValues)
    throw new Error("Secure randomness is unavailable in this browser.");
  const word = new Uint32Array(1);
  cryptoProvider.getRandomValues(word);
  return word[0] / 0x100000000;
}
