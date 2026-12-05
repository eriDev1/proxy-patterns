import { IClock } from '../shared/IClock';
import { CacheSettings } from './CacheSettings';
import { IDataFetcher } from './IDataFetcher';
import { CacheEntrySummary, IManagedCache } from './IManagedCache';
import { CacheableQuery, buildCacheKey } from './cacheKey';
import { EvictionPolicyName, IEvictionPolicy } from './eviction/IEvictionPolicy';
import { CacheEventType } from './events/CacheEvent';
import { ICacheObserver } from './events/ICacheObserver';
import { CacheEntry } from './store/CacheEntry';
import { ICacheStore } from './store/ICacheStore';

export interface CacheProxyDependencies<TQuery, TResult> {
  namespace: string;
  realFetcher: IDataFetcher<TQuery, TResult>;
  store: ICacheStore<TResult>;
  settings: CacheSettings;
  clock: IClock;
  observers: readonly ICacheObserver[];
}

type Lookup<T> =
  | { state: 'fresh'; entry: CacheEntry<T> }
  | { state: 'stale'; entry: CacheEntry<T> }
  | { state: 'missing' };

export class CacheProxy<TQuery extends CacheableQuery<TQuery>, TResult>
  implements IDataFetcher<TQuery, TResult>, IManagedCache
{
  private readonly namespace: string;
  private readonly realFetcher: IDataFetcher<TQuery, TResult>;
  private readonly store: ICacheStore<TResult>;
  private readonly settings: CacheSettings;
  private readonly clock: IClock;
  private readonly observers: readonly ICacheObserver[];
  private readonly inFlight = new Map<string, Promise<TResult>>();
  private generation = 0;

  constructor(dependencies: CacheProxyDependencies<TQuery, TResult>) {
    this.namespace = dependencies.namespace;
    this.realFetcher = dependencies.realFetcher;
    this.store = dependencies.store;
    this.settings = dependencies.settings;
    this.clock = dependencies.clock;
    this.observers = dependencies.observers;
  }

  get evictionPolicy(): EvictionPolicyName {
    return this.store.evictionPolicy;
  }

  async fetch(query: TQuery): Promise<TResult> {
    const key = buildCacheKey(this.namespace, query);
    const lookup = this.lookup(key);

    if (lookup.state === 'fresh') {
      this.emit('HIT', key);
      return lookup.entry.value;
    }

    if (lookup.state === 'stale') {
      this.emit('STALE', key);
      this.revalidateInBackground(key, query);
      return lookup.entry.value;
    }

    const pending = this.inFlight.get(key);
    if (pending) {
      this.emit('COALESCED', key);
      return pending;
    }

    this.emit('MISS', key);
    return this.loadFromRealFetcher(key, query);
  }

  invalidate(): void {
    this.generation += 1;
    this.inFlight.clear();
    this.store.clear();
    this.emit('INVALIDATE', `${this.namespace}:*`);
  }

  useEvictionPolicy(policy: IEvictionPolicy): void {
    this.store.useEvictionPolicy(policy);
  }

  describeEntries(): CacheEntrySummary[] {
    const now = this.clock.now();
    return this.store
      .list()
      .map((entry) => ({
        key: entry.key,
        status: entry.expiresAt > now ? ('fresh' as const) : ('stale' as const),
        storedAt: entry.storedAt,
        expiresAt: entry.expiresAt,
        staleUntil: this.staleUntil(entry),
        ttlRemainingMs: entry.expiresAt - now,
      }))
      .filter((entry) => entry.staleUntil > now);
  }

  private lookup(key: string): Lookup<TResult> {
    const entry = this.store.get(key);
    if (!entry) {
      return { state: 'missing' };
    }

    const now = this.clock.now();
    if (now < entry.expiresAt) {
      return { state: 'fresh', entry };
    }
    if (now < this.staleUntil(entry)) {
      return { state: 'stale', entry };
    }

    this.store.delete(key);
    this.emit('EXPIRED', key);
    return { state: 'missing' };
  }

  private staleUntil(entry: CacheEntry<TResult>): number {
    return entry.expiresAt + this.settings.staleWhileRevalidateMs;
  }

  private revalidateInBackground(key: string, query: TQuery): void {
    if (this.inFlight.has(key)) {
      return;
    }
    this.emit('REFRESH', key);
    this.loadFromRealFetcher(key, query).catch(() => undefined);
  }

  private loadFromRealFetcher(key: string, query: TQuery): Promise<TResult> {
    const startedAt = this.clock.now();
    const generation = this.generation;

    const request = this.realFetcher
      .fetch(query)
      .then(
        (value) => {
          if (generation === this.generation) {
            this.save(key, value, startedAt);
          }
          return value;
        },
        (error: unknown) => {
          this.emit('ERROR', key, this.clock.now() - startedAt);
          throw error;
        }
      )
      .finally(() => {
        if (this.inFlight.get(key) === request) {
          this.inFlight.delete(key);
        }
      });

    this.inFlight.set(key, request);
    return request;
  }

  private save(key: string, value: TResult, startedAt: number): void {
    const storedAt = this.clock.now();
    const evictedKeys = this.store.set({
      key,
      value,
      storedAt,
      expiresAt: storedAt + this.settings.ttlMs,
    });

    this.emit('STORE', key, storedAt - startedAt);
    for (const evictedKey of evictedKeys) {
      this.emit('EVICT', evictedKey);
    }
  }

  private emit(type: CacheEventType, key: string, durationMs?: number): void {
    const event = { type, source: this.namespace, key, at: this.clock.now(), durationMs };
    for (const observer of this.observers) {
      observer.notify(event);
    }
  }
}
