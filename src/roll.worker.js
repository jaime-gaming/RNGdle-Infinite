import manifest from "./data/game-index.json" with { type: "json" };
import { createGameIndex, createScoreTable } from "./game-index.js";
import { randomNumber } from "./random.js";

import { readIndex } from "./load-index.js";

let epBytes, scoreTablePromise, badgeBytes, indexPromise;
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
function loadScoreTable() {
  if (!scoreTablePromise)
    scoreTablePromise = loadEp()
      .then((ep) => createScoreTable(ep))
      .catch((error) => {
        scoreTablePromise = null;
        throw error;
      });
  return scoreTablePromise;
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
        "roll-chest",
        "restore",
        "roll-many",
        "restore-many",
      ].includes(type)
    )
      throw new Error("Unknown request");
    let result = null;
    if (type === "init") {
      await loadEp();
      void load().catch(() => {});
      result = { scoringReady: false };
    } else if (type === "status") {
      const ready = !!indexPromise && (await settled(indexPromise));
      result = { scoringReady: ready };
    } else if (type === "roll-chest") {
      const table = await loadScoreTable();
      result = table.drawForMinTier(data.minTier, data.count ?? 6);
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
