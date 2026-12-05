import { IDataFetcher } from '../domain/interfaces/IDataFetcher';
import { IClock } from '../domain/interfaces/IClock';
import { CacheEntry } from './CacheEntry';
import { CacheSettings } from './CacheSettings';
import { ICacheStore } from './ICacheStore';
import { CacheEntrySummary, IManagedCache } from './IManagedCache';
import { CacheableQuery, buildCacheKey } from './cacheKey';
import { CacheEventType } from './events/CacheEvent';
import { ICacheObserver } from './events/ICacheObserver';

export interface CacheProxyDependencies<TQuery, TResult> {
  source: string;
  realFetcher: IDataFetcher<TQuery, TResult>;
  store: ICacheStore<TResult>;
  settings: CacheSettings;
  clock: IClock;
  observers: readonly ICacheObserver[];
}

export class CacheProxy<TQuery extends CacheableQuery<TQuery>, TResult>
  implements IDataFetcher<TQuery, TResult>, IManagedCache
{
  readonly source: string;
  private readonly realFetcher: IDataFetcher<TQuery, TResult>;
  private readonly store: ICacheStore<TResult>;
  private readonly settings: CacheSettings;
  private readonly clock: IClock;
  private readonly observers: readonly ICacheObserver[];
  private readonly inFlight = new Map<string, Promise<TResult>>();
  private generation = 0;

  constructor(dependencies: CacheProxyDependencies<TQuery, TResult>) {
    this.source = dependencies.source;
    this.realFetcher = dependencies.realFetcher;
    this.store = dependencies.store;
    this.settings = dependencies.settings;
    this.clock = dependencies.clock;
    this.observers = dependencies.observers;
  }

  async fetch(query: TQuery): Promise<TResult> {
    const key = buildCacheKey(this.source, query);

    const fresh = this.readFresh(key);
    if (fresh) {
      this.emit('HIT', key);
      return fresh.value;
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
    this.emit('INVALIDATE', `${this.source}:*`);
  }

  describeEntries(): CacheEntrySummary[] {
    const now = this.clock.now();
    return this.store
      .list()
      .filter((entry) => entry.expiresAt > now)
      .map((entry) => ({
        source: this.source,
        key: entry.key,
        storedAt: entry.storedAt,
        expiresAt: entry.expiresAt,
        ttlRemainingMs: entry.expiresAt - now,
      }));
  }

  private readFresh(key: string): CacheEntry<TResult> | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }

    if (entry.expiresAt <= this.clock.now()) {
      this.store.delete(key);
      this.emit('EXPIRED', key);
      return undefined;
    }

    return entry;
  }

  private loadFromRealFetcher(key: string, query: TQuery): Promise<TResult> {
    const startedAt = this.clock.now();
    const generation = this.generation;

    const request = this.realFetcher
      .fetch(query)
      .then((value) => {
        if (generation === this.generation) {
          this.save(key, value, startedAt);
        }
        return value;
      })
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
    const event = { type, source: this.source, key, at: this.clock.now(), durationMs };
    for (const observer of this.observers) {
      observer.notify(event);
    }
  }
}
