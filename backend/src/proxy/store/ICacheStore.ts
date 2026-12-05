import { CacheEntry } from './CacheEntry';

export interface ICacheStore<T> {
  get(key: string): CacheEntry<T> | undefined;
  set(entry: CacheEntry<T>): string[];
  delete(key: string): boolean;
  clear(): number;
  list(): CacheEntry<T>[];
}
