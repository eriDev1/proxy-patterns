import { FetcherProxy } from '../FetcherProxy';
import { EVICTION_POLICIES } from '../cache/EvictionPolicy';
import { CacheEntry, MemoryCacheStore } from '../cache/MemoryCacheStore';
import { Query } from '../cache/cacheKey';
import { createEvictionPolicy } from '../cache/createEvictionPolicy';

export type CacheSettings = {
  ttlMs: number;
  staleWhileRevalidateMs: number;
  maxEntries: number;
  evictionPolicy: string;
};

export interface CacheEntrySummary {
  key: string;
  storedAt: number;
  expiresAt: number;
  staleUntil: number;
}

export class CacheProxy<TQuery extends Query<TQuery>, TResult> extends FetcherProxy<TQuery, TResult, CacheSettings> {
  protected readonly definitions = [
    { key: 'ttlMs', label: 'Time to live', min: 100, max: 3_600_000, step: 1_000, unit: 'ms' },
    { key: 'staleWhileRevalidateMs', label: 'Stale while revalidate', max: 3_600_000, step: 1_000, unit: 'ms' },
    { key: 'maxEntries', label: 'Max entries', min: 1, max: 1_000 },
    { key: 'evictionPolicy', label: 'Eviction policy', options: EVICTION_POLICIES },
  ];
  private readonly store = new MemoryCacheStore<TQuery, TResult>(
    createEvictionPolicy(this.settings.evictionPolicy),
    this.settings.maxEntries
  );
  private readonly inFlight = new Map<string, Promise<TResult>>();
  private generation = 0;
  private totalMissMs = 0;

  async fetch(query: TQuery): Promise<TResult> {
    const key = this.keyOf(query);
    const entry = this.lookup(key);
    const now = this.context.clock.now();

    if (entry && now < entry.expiresAt) {
      entry.hits += 1;
      this.emit('HIT', key);
      return entry.value;
    }
    if (entry) {
      entry.hits += 1;
      this.emit('STALE', key);
      this.revalidate(key, query);
      return entry.value;
    }
    const pending = this.inFlight.get(key);
    if (pending) {
      this.emit('COALESCED', key);
      return pending;
    }
    this.emit('MISS', key);
    return this.load(key, query);
  }

  invalidate(match: Partial<TQuery> = {}): void {
    this.generation += 1;
    this.inFlight.clear();
    for (const entry of this.store.list()) {
      if (matches(entry.query, match)) this.store.delete(entry.key);
    }
    this.emit('INVALIDATE', this.keyOf(match as TQuery).replace(/:$/, ':*'));
  }

  put(query: TQuery, value: TResult): void {
    this.generation += 1;
    this.save(this.keyOf(query), query, value, this.context.clock.now());
  }

  refreshExpiring(withinMs: number, minHits: number): number {
    const deadline = this.context.clock.now() + withinMs;
    const due = this.store
      .list()
      .filter((entry) => entry.expiresAt <= deadline && entry.hits >= minHits && !this.inFlight.has(entry.key));
    for (const entry of due) {
      this.emit('PREFETCH', entry.key);
      this.load(entry.key, entry.query).catch(() => undefined);
    }
    return due.length;
  }

  entries(): CacheEntrySummary[] {
    return this.store.list().map(({ key, storedAt, expiresAt }) => ({
      key,
      storedAt,
      expiresAt,
      staleUntil: expiresAt + this.settings.staleWhileRevalidateMs,
    }));
  }

  reset(): void {
    super.reset();
    this.totalMissMs = 0;
  }

  protected stats(): Record<string, number> {
    const served = this.count('HIT') + this.count('STALE') + this.count('COALESCED');
    const requests = served + this.count('MISS');
    return {
      requests,
      hits: this.count('HIT'),
      stale: this.count('STALE'),
      coalesced: this.count('COALESCED'),
      prefetched: this.count('PREFETCH'),
      misses: this.count('MISS'),
      evictions: this.count('EVICT'),
      entries: this.store.size,
      hitRatio: requests === 0 ? 0 : served / requests,
      avgMissMs: this.count('STORE') === 0 ? 0 : this.totalMissMs / this.count('STORE'),
    };
  }

  protected applySettings(): void {
    const evicted = this.store.reconfigure(
      createEvictionPolicy(this.settings.evictionPolicy),
      this.settings.maxEntries
    );
    for (const key of evicted) this.emit('EVICT', key);
  }

  private lookup(key: string): CacheEntry<TQuery, TResult> | undefined {
    const entry = this.store.get(key);
    if (entry && this.context.clock.now() >= entry.expiresAt + this.settings.staleWhileRevalidateMs) {
      this.store.delete(key);
      this.emit('EXPIRED', key);
      return undefined;
    }
    return entry;
  }

  private revalidate(key: string, query: TQuery): void {
    if (this.inFlight.has(key)) return;
    this.emit('REFRESH', key);
    this.load(key, query).catch(() => undefined);
  }

  private load(key: string, query: TQuery): Promise<TResult> {
    const startedAt = this.context.clock.now();
    const generation = this.generation;
    const request = this.inner
      .fetch(query)
      .then(
        (value) => {
          if (generation === this.generation) this.save(key, query, value, startedAt);
          return value;
        },
        (error: unknown) => {
          this.emit('ERROR', key, this.context.clock.now() - startedAt);
          throw error;
        }
      )
      .finally(() => {
        if (this.inFlight.get(key) === request) this.inFlight.delete(key);
      });
    this.inFlight.set(key, request);
    return request;
  }

  private save(key: string, query: TQuery, value: TResult, startedAt: number): void {
    const storedAt = this.context.clock.now();
    const evicted = this.store.set({ key, query, value, storedAt, expiresAt: storedAt + this.settings.ttlMs, hits: 0 });
    this.totalMissMs += storedAt - startedAt;
    this.emit('STORE', key, storedAt - startedAt);
    for (const evictedKey of evicted) this.emit('EVICT', evictedKey);
  }
}

function matches<TQuery>(query: TQuery, match: Partial<TQuery>): boolean {
  return Object.entries(match).every(([field, value]) => query[field as keyof TQuery] === value);
}
