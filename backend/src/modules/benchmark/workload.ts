export type Distribution = 'zipf' | 'uniform';

export interface WorkloadOptions {
  requests: number;
  uniqueQueries: number;
  distribution: Distribution;
  seed: number;
}

export const SEARCH_TERMS = [
  'the',
  'design',
  'patterns',
  'code',
  'hobbit',
  'dune',
  'war',
  'world',
  'king',
  'life',
  'love',
  'night',
  'house',
  'time',
  'story',
  'history',
  'art',
  'man',
  'book',
  'city',
] as const;

const ZIPF_EXPONENT = 1.1;

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildWorkload(options: WorkloadOptions, terms: readonly string[] = SEARCH_TERMS): string[] {
  const pool = terms.slice(0, Math.max(1, Math.min(options.uniqueQueries, terms.length)));
  const weights = pool.map((_, rank) => (options.distribution === 'zipf' ? 1 / Math.pow(rank + 1, ZIPF_EXPONENT) : 1));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const random = seededRandom(options.seed);
  const pick = () => {
    let target = random() * total;
    return pool.find((_, index) => (target -= weights[index]) <= 0) ?? pool[pool.length - 1];
  };
  return Array.from({ length: options.requests }, pick);
}
