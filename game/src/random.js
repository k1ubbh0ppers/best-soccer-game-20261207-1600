// random.js — one tiny seeded random generator (mulberry32) plus helpers.
// One job: deterministic randomness, so ?seed=1 always builds the same scenes.

export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFromList(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function randomInRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randomSign(rng) {
  return rng() < 0.5 ? -1 : 1;
}
