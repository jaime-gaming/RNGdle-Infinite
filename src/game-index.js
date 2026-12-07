import metadata from "./data/badge-metadata.json" with { type: "json" };
import manifest from "./data/game-index.json" with { type: "json" };
import { originalsByNumber } from "./infinite-badges.js";
import { rankScore, lowerBound } from "./probability.js";
import { findEquation, getContributors } from "./contributors.js";

import { randomInt, randomNumber } from "./random.js";

export function createScoreTable(epBuffer, { originals = true } = {}) {
  if (epBuffer.byteLength !== manifest.files.ep.inflatedBytes)
    throw new Error("Invalid scoring index size");
  const view = new DataView(epBuffer);
  const scores = new Uint32Array(manifest.population);
  for (let i = 0; i < scores.length; i++)
    scores[i] = view.getUint32(i * 4, true);
  if (originals)
    for (const [number, badges] of originalsByNumber) {
      scores[number] += badges.reduce((sum, b) => sum + b.ep, 0);
    }
  const tierPools = new Map();
  function tierOfScore(score) {
    return manifest.tiers.findLast((t) => score >= t.minEP)?.id ?? "trash";
  }
  function drawForMinTier(minTier, count = 6, cryptoProvider) {
    const floor = manifest.tiers.find((t) => t.id === minTier);
    if (!floor) throw new RangeError("Unknown minimum tier");
    if (!Number.isSafeInteger(count) || count < 1 || count > 24)
      throw new RangeError("Invalid draw count");
    const minEP = floor.minEP;
    const dense = floor.count >= 50000;
    const draws = [];
    if (dense) {
      for (let i = 0; i < count; i += 1) {
        let number;
        do {
          number = randomNumber(cryptoProvider);
        } while (scores[number] < minEP);
        draws.push({ number, tier: tierOfScore(scores[number]) });
      }
      return draws;
    }
    let pool = tierPools.get(minTier);
    if (!pool) {
      const list = [];
      for (let n = 0; n < scores.length; n += 1) {
        if (scores[n] >= minEP) list.push(n);
      }
      pool = Uint32Array.from(list);
      tierPools.set(minTier, pool);
    }
    for (let i = 0; i < count; i += 1) {
      const number = pool[randomInt(pool.length, cryptoProvider)];
      draws.push({ number, tier: tierOfScore(scores[number]) });
    }
    return draws;
  }
  return { scores, tierOfScore, drawForMinTier };
}

export function createGameIndex(
  epBuffer,
  badgeBuffer,
  { originals = true } = {},
) {
  if (
    epBuffer.byteLength !== manifest.files.ep.inflatedBytes ||
    badgeBuffer.byteLength !== manifest.files.badge.inflatedBytes
  )
    throw new Error("Invalid scoring index size");
  if (
    metadata.length !== manifest.badgeIds.length ||
    metadata.some((b, i) => b.id !== manifest.badgeIds[i])
  )
    throw new Error("Badge index order mismatch");
  const view = new DataView(epBuffer),
    scores = new Uint32Array(manifest.population);
  for (let i = 0; i < scores.length; i++)
    scores[i] = view.getUint32(i * 4, true);

  if (originals)
    for (const [number, badges] of originalsByNumber) {
      scores[number] += badges.reduce((sum, b) => sum + b.ep, 0);
    }
  const sorted = scores.slice().sort(),
    bits = new Uint8Array(badgeBuffer);

  const tiers = manifest.tiers.map((tier, i) => ({
    ...tier,
    count:
      (i + 1 < manifest.tiers.length
        ? lowerBound(sorted, manifest.tiers[i + 1].minEP)
        : sorted.length) - lowerBound(sorted, tier.minEP),
  }));
  function evaluate(number) {
    if (
      !Number.isInteger(number) ||
      number < 0 ||
      number >= manifest.population
    )
      throw new RangeError("Number outside the legal range");
    const earned = metadata.filter(
      (_, i) =>
        bits[i * manifest.rowBytes + (number >> 3)] & (1 << (number & 7)),
    );
    if (originals) earned.push(...(originalsByNumber.get(number) ?? []));
    const winners = new Map();
    for (const b of earned)
      if (
        b.family &&
        (!winners.has(b.family) || b.ep > winners.get(b.family).ep)
      )
        winners.set(b.family, b);
    const equation = earned.some((b) => b.id === "EQUATION")
      ? findEquation(number)
      : null;
    const badges = earned
      .map((b) => ({
        ...b,
        isScoring: !b.family || winners.get(b.family).id === b.id,
        contributors: getContributors(b, number, equation),
      }))
      .sort((a, b) => b.ep - a.ep);
    const totalEP = scores[number];
    if (
      badges.reduce((sum, b) => sum + (b.isScoring ? b.ep : 0), 0) !== totalEP
    )
      throw new Error("Badge and score indexes disagree");
    const rank = rankScore(sorted, totalEP),
      tier = tiers.findLast((t) => totalEP >= t.minEP);
    return {
      number,
      totalEP,
      percentile: rank.percentile,
      rank,
      tier: tier.id,
      tierProbability: (100 * tier.count) / manifest.population,
      tierCount: tier.count,
      badges,
      equation,
    };
  }
  return { evaluate, tiers };
}
