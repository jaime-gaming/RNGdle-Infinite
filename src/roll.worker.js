import manifest from "./data/game-index.json" with { type: "json" };
import { createGameIndex } from "./game-index.js";
import { randomNumber } from "./random.js";

import { readIndex } from "./load-index.js";

// Both tables are downloaded once. The scoring table is smaller on the wire and
// is the one the first screen waits for, so it is requested first and on its
// own; the badge grid keeps downloading beside it and is joined before a roll
// is scored.
let epBytes, badgeBytes, indexPromise;
function loadEp() {
  if (!epBytes)
    epBytes = readIndex(manifest.files.ep, import.meta.env.BASE_URL).catch(
      (error) => {
        epBytes = null;
        throw error;
      },
    );
  return epBytes;
}
function loadBadges() {
  if (!badgeBytes)
    badgeBytes = readIndex(
      manifest.files.badge,
      import.meta.env.BASE_URL,
    ).catch((error) => {
      badgeBytes = null;
      throw error;
    });
  return badgeBytes;
}
function load() {
  if (!indexPromise)
    indexPromise = Promise.all([loadEp(), loadBadges()])
      .then(([ep, badges]) => createGameIndex(ep, badges))
      .catch((error) => {
        indexPromise = null;
        throw error;
      });
  return indexPromise;
}

const BATCH_MAX = 360;
function validCount(count) {
  return Number.isSafeInteger(count) && count >= 1 && count <= BATCH_MAX;
}
function validNumbers(numbers) {
  return (
    Array.isArray(numbers) &&
    numbers.length >= 1 &&
    numbers.length <= BATCH_MAX &&
    numbers.every((n) => Number.isSafeInteger(n) && n >= 0 && n < 1000001)
  );
}

async function bothTablesReady() {
  if (!indexPromise) return false;
  return settled(indexPromise);
}

function settled(promise) {
  return promise.then(
    () => true,
    () => false,
  );
}

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    if (
      ![
        "init",
        "status",
        "roll",
        "restore",
        "roll-many",
        "restore-many",
      ].includes(type)
    )
      throw new Error("Unknown request");
    let result = null;
    if (type === "init") {
      // The screen opens on the scoring table alone; the badge grid downloads
      // beside it and the first roll waits for it.
      await loadEp();
      void load().catch(() => {});
      result = { scoringReady: false };
    } else if (type === "status") {
      const ready = !!indexPromise && (await settled(indexPromise));
      result = { scoringReady: ready };
    } else {
      const index = await load();
      if (type === "roll") result = index.evaluate(randomNumber());
      else if (type === "restore") result = index.evaluate(data.number);
      else if (type === "roll-many") {
        if (!validCount(data.count)) throw new Error("Invalid batch size");
        const numbers = [];
        for (let i = 0; i < data.count; i++) numbers.push(randomNumber());
        result = numbers;
      } else if (type === "restore-many") {
        if (!validNumbers(data.numbers))
          throw new Error("Invalid batch numbers");
        result = data.numbers.map((number) => index.evaluate(number));
      }
    }
    const ready =
      type === "status" ? !!result?.scoringReady : await bothTablesReady();
    self.postMessage({ id, result, ready });
  } catch (error) {
    self.postMessage({
      id,
      error: error.message || "Unable to generate a roll. Please retry.",
    });
  }
};
