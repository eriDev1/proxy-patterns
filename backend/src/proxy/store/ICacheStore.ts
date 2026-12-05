import { EvictionPolicyName, IEvictionPolicy } from '../eviction/IEvictionPolicy';
import { CacheEntry } from './CacheEntry';

export interface ICacheStore<T> {
  readonly evictionPolicy: EvictionPolicyName;
  get(key: string): CacheEntry<T> | undefined;
  set(entry: CacheEntry<T>): string[];
  delete(key: string): boolean;
  clear(): number;
  list(): CacheEntry<T>[];
  useEvictionPolicy(policy: IEvictionPolicy): void;
}
