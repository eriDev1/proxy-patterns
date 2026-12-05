import { CacheSettings } from '../CacheSettings';
import { EvictionPolicyName, IEvictionPolicy } from '../eviction/IEvictionPolicy';
import { CacheEntry } from './CacheEntry';
import { ICacheStore } from './ICacheStore';

export class InMemoryCacheStore<T> implements ICacheStore<T> {
  private readonly entries = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly settings: CacheSettings,
    private policy: IEvictionPolicy
  ) {}

  get evictionPolicy(): EvictionPolicyName {
    return this.policy.name;
  }

  get(key: string): CacheEntry<T> | undefined {
    const entry = this.entries.get(key);
    if (entry) {
      this.policy.recordAccess(key);
    }
    return entry;
  }

  set(entry: CacheEntry<T>): string[] {
    this.entries.set(entry.key, entry);
    this.policy.recordInsert(entry.key);
    return this.evictOverflow();
  }

  delete(key: string): boolean {
    const removed = this.entries.delete(key);
    if (removed) {
      this.policy.recordRemoval(key);
    }
    return removed;
  }

  clear(): number {
    const removed = this.entries.size;
    this.entries.clear();
    this.policy.reset();
    return removed;
  }

  list(): CacheEntry<T>[] {
    return [...this.entries.values()];
  }

  useEvictionPolicy(policy: IEvictionPolicy): void {
    for (const key of this.entries.keys()) {
      policy.recordInsert(key);
    }
    this.policy = policy;
  }

  private evictOverflow(): string[] {
    const evicted: string[] = [];
    while (this.entries.size > this.settings.maxEntries) {
      const victim = this.policy.selectVictim();
      if (victim === undefined) break;
      this.entries.delete(victim);
      this.policy.recordRemoval(victim);
      evicted.push(victim);
    }
    return evicted;
  }
}
