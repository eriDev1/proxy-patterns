import { CacheEvent, CacheEventType } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export type CacheEventCounts = Record<CacheEventType, number>;

export interface CacheStats {
  counts: CacheEventCounts;
  hitRatio: number;
  avgMissMs: number;
}

function emptyCounts(): CacheEventCounts {
  return { HIT: 0, MISS: 0, COALESCED: 0, STORE: 0, EXPIRED: 0, EVICT: 0, INVALIDATE: 0 };
}

export class StatsCacheObserver implements ICacheObserver {
  private counts = emptyCounts();
  private totalMissMs = 0;

  notify(event: CacheEvent): void {
    this.counts[event.type] += 1;
    if (event.type === 'STORE') {
      this.totalMissMs += event.durationMs ?? 0;
    }
  }

  snapshot(): CacheStats {
    const { HIT, MISS, COALESCED, STORE } = this.counts;
    const servedWithoutFetching = HIT + COALESCED;
    const requests = servedWithoutFetching + MISS;
    return {
      counts: { ...this.counts },
      hitRatio: requests === 0 ? 0 : servedWithoutFetching / requests,
      avgMissMs: STORE === 0 ? 0 : this.totalMissMs / STORE,
    };
  }

  reset(): void {
    this.counts = emptyCounts();
    this.totalMissMs = 0;
  }
}
