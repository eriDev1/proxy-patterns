import { RandomSource, seededRandom } from '../shared/random';

export type Distribution = 'zipf' | 'uniform';

export interface WorkloadOptions {
  requests: number;
  uniqueQueries: number;
  distribution: Distribution;
  seed: number;
}

export const SEARCH_TERMS: readonly string[] = [
  'tolkien', 'orwell', 'austen', 'patterns', 'dostoevsky', 'tolstoy', 'bronte', 'huxley',
  'bradbury', 'shelley', 'stoker', 'homer', 'golding', 'coelho', 'harari', 'martin',
  'fowler', 'gamma', 'freeman', 'hunt', 'fitzgerald', 'lee', 'salinger', 'herbert',
  'code', 'war', 'farm', 'world', 'pride', 'king',
];

const ZIPF_EXPONENT = 1.1;

function zipfPicker(size: number, random: RandomSource): () => number {
  const weights = Array.from({ length: size }, (_, rank) => 1 / Math.pow(rank + 1, ZIPF_EXPONENT));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return () => {
    let target = random() * total;
    for (let index = 0; index < weights.length; index++) {
      target -= weights[index];
      if (target <= 0) return index;
    }
    return weights.length - 1;
  };
}

function uniformPicker(size: number, random: RandomSource): () => number {
  return () => Math.floor(random() * size);
}

export function buildWorkload(
  options: WorkloadOptions,
  terms: readonly string[] = SEARCH_TERMS
): string[] {
  const size = Math.max(1, Math.min(options.uniqueQueries, terms.length));
  const pool = terms.slice(0, size);
  const random = seededRandom(options.seed);
  const pick = options.distribution === 'zipf' ? zipfPicker(size, random) : uniformPicker(size, random);
  return Array.from({ length: options.requests }, () => pool[pick()]);
}
