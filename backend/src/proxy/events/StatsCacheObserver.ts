import { CACHE_EVENT_TYPES, CacheEvent, CacheEventType } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export type CacheEventCounts = Record<CacheEventType, number>;

export interface CacheStats {
  counts: CacheEventCounts;
  requests: number;
  hitRatio: number;
  avgMissMs: number;
}

interface SourceCounters {
  counts: CacheEventCounts;
  totalStoreMs: number;
}

function emptyCounters(): SourceCounters {
  const counts = Object.fromEntries(CACHE_EVENT_TYPES.map((type) => [type, 0])) as CacheEventCounts;
  return { counts, totalStoreMs: 0 };
}

export class StatsCacheObserver implements ICacheObserver {
  private readonly bySource = new Map<string, SourceCounters>();

  notify(event: CacheEvent): void {
    const counters = this.countersFor(event.source);
    counters.counts[event.type] += 1;
    if (event.type === 'STORE') {
      counters.totalStoreMs += event.durationMs ?? 0;
    }
  }

  snapshot(source: string): CacheStats {
    const { counts, totalStoreMs } = this.countersFor(source);
    const servedFromCache = counts.HIT + counts.STALE + counts.COALESCED;
    const requests = servedFromCache + counts.MISS;
    return {
      counts: { ...counts },
      requests,
      hitRatio: requests === 0 ? 0 : servedFromCache / requests,
      avgMissMs: counts.STORE === 0 ? 0 : totalStoreMs / counts.STORE,
    };
  }

  reset(source: string): void {
    this.bySource.set(source, emptyCounters());
  }

  private countersFor(source: string): SourceCounters {
    let counters = this.bySource.get(source);
    if (!counters) {
      counters = emptyCounters();
      this.bySource.set(source, counters);
    }
    return counters;
  }
}
