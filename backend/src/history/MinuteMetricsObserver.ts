import { CacheEvent } from '../proxy/events/CacheEvent';
import { ICacheObserver } from '../proxy/events/ICacheObserver';
import { IClock } from '../shared/IClock';
import { MinuteMetrics } from './HistoryRecords';
import { IHistoryStore } from './IHistoryStore';

interface Bucket {
  metrics: MinuteMetrics;
  storeMsTotal: number;
  storeCount: number;
}

const MINUTE_MS = 60_000;
const KEEP_UNSAVED_MS = 60 * MINUTE_MS;

function bucketStartOf(at: number): number {
  return Math.floor(at / MINUTE_MS) * MINUTE_MS;
}

function emptyMetrics(source: string, bucketStart: number): MinuteMetrics {
  return {
    source,
    bucketStart: new Date(bucketStart).toISOString(),
    requests: 0,
    hits: 0,
    misses: 0,
    stale: 0,
    coalesced: 0,
    throttled: 0,
    errors: 0,
    evictions: 0,
    avgMissMs: null,
  };
}

export class MinuteMetricsObserver implements ICacheObserver {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly store: IHistoryStore,
    private readonly clock: IClock,
    private readonly onError: (error: unknown) => void
  ) {}

  notify(event: CacheEvent): void {
    const start = bucketStartOf(event.at);
    const id = `${event.source}|${start}`;
    let bucket = this.buckets.get(id);
    if (!bucket) {
      bucket = { metrics: emptyMetrics(event.source, start), storeMsTotal: 0, storeCount: 0 };
      this.buckets.set(id, bucket);
    }
    const metrics = bucket.metrics;
    switch (event.type) {
      case 'HIT':
        metrics.hits += 1;
        metrics.requests += 1;
        break;
      case 'STALE':
        metrics.stale += 1;
        metrics.requests += 1;
        break;
      case 'COALESCED':
        metrics.coalesced += 1;
        metrics.requests += 1;
        break;
      case 'MISS':
        metrics.misses += 1;
        metrics.requests += 1;
        break;
      case 'STORE':
        bucket.storeMsTotal += event.durationMs ?? 0;
        bucket.storeCount += 1;
        metrics.avgMissMs = bucket.storeMsTotal / bucket.storeCount;
        break;
      case 'THROTTLED':
        metrics.throttled += 1;
        break;
      case 'ERROR':
        metrics.errors += 1;
        break;
      case 'EVICT':
        metrics.evictions += 1;
        break;
    }
  }

  async flush(): Promise<void> {
    if (this.buckets.size === 0) return;
    try {
      await this.store.upsertMetrics([...this.buckets.values()].map((bucket) => bucket.metrics));
      this.dropBucketsBefore(bucketStartOf(this.clock.now()));
    } catch (error) {
      this.dropBucketsBefore(this.clock.now() - KEEP_UNSAVED_MS);
      this.onError(error);
    }
  }

  private dropBucketsBefore(cutoff: number): void {
    for (const [id, bucket] of this.buckets) {
      if (Date.parse(bucket.metrics.bucketStart) < cutoff) {
        this.buckets.delete(id);
      }
    }
  }
}
