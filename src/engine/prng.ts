/**
 * Deterministic PRNG (Mulberry32) and FNV-1a string hashing utilities.
 * Pure TypeScript with zero DOM or platform dependencies.
 */

export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededRng(seedOrKey: number | string): () => number {
  const seed = typeof seedOrKey === 'string' ? fnv1aHash(seedOrKey) : seedOrKey;
  return mulberry32(seed);
}

export function randomInt(
  rng: () => number,
  minInclusive: number,
  maxInclusive: number,
): number {
  const min = Math.ceil(minInclusive);
  const max = Math.floor(maxInclusive);
  if (max <= min) return min;
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function randomFloat(rng: () => number, min: number, max: number): number {
  if (max <= min) return min;
  return rng() * (max - min) + min;
}

export function pickOne<T>(rng: () => number, items: readonly T[]): T {
  const index = Math.floor(rng() * items.length);
  return items[Math.min(index, items.length - 1)];
}

export function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
