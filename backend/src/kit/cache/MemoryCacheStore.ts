import { EvictionPolicy } from './EvictionPolicy';

export interface CacheEntry<TQuery, T> {
  key: string;
  query: TQuery;
  value: T;
  storedAt: number;
  expiresAt: number;
  hits: number;
}

export class MemoryCacheStore<TQuery, T> {
  private readonly entries = new Map<string, CacheEntry<TQuery, T>>();

  constructor(
    private policy: EvictionPolicy,
    private maxEntries: number
  ) {}

  get size(): number {
    return this.entries.size;
  }

  get policyName(): string {
    return this.policy.name;
  }

  get(key: string): CacheEntry<TQuery, T> | undefined {
    const entry = this.entries.get(key);
    if (entry) this.policy.recordAccess(key);
    return entry;
  }

  set(entry: CacheEntry<TQuery, T>): string[] {
    this.entries.set(entry.key, entry);
    this.policy.recordInsert(entry.key);
    return this.evictOverflow();
  }

  delete(key: string): void {
    this.entries.delete(key);
    this.policy.recordRemoval(key);
  }

  clear(): void {
    for (const key of this.entries.keys()) this.delete(key);
  }

  list(): CacheEntry<TQuery, T>[] {
    return [...this.entries.values()];
  }

  reconfigure(policy: EvictionPolicy, maxEntries: number): string[] {
    if (policy.name !== this.policy.name) {
      for (const key of this.entries.keys()) policy.recordInsert(key);
      this.policy = policy;
    }
    this.maxEntries = maxEntries;
    return this.evictOverflow();
  }

  private evictOverflow(): string[] {
    const evicted: string[] = [];
    while (this.entries.size > this.maxEntries) {
      const victim = this.policy.selectVictim();
      if (victim === undefined) break;
      this.delete(victim);
      evicted.push(victim);
    }
    return evicted;
  }
}
