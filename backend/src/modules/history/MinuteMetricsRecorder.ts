import { Clock } from '../../kit/Clock';
import { CacheEventType, CacheObserver, RecordedEvent } from '../../kit/events/CacheEvent';
import { HistoryRepository } from './HistoryRepository';
import { MinuteMetrics } from './types';

type Counter = 'requests' | 'hits' | 'misses' | 'stale' | 'coalesced' | 'throttled' | 'errors' | 'evictions';

const COUNTERS: Partial<Record<CacheEventType, Counter[]>> = {
  HIT: ['hits', 'requests'],
  STALE: ['stale', 'requests'],
  COALESCED: ['coalesced', 'requests'],
  MISS: ['misses', 'requests'],
  THROTTLED: ['throttled'],
  ERROR: ['errors'],
  EVICT: ['evictions'],
};

const MINUTE_MS = 60_000;
const KEEP_UNSAVED_MS = 60 * MINUTE_MS;

interface Bucket {
  metrics: MinuteMetrics;
  missMs: number;
  stores: number;
}

export class MinuteMetricsRecorder implements CacheObserver {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly repository: HistoryRepository,
    private readonly clock: Clock,
    private readonly onError: (error: unknown) => void
  ) {}

  notify(event: RecordedEvent): void {
    const bucket = this.bucketFor(event.source, Math.floor(event.at / MINUTE_MS) * MINUTE_MS);
    for (const counter of COUNTERS[event.type] ?? []) bucket.metrics[counter] += 1;
    if (event.type === 'STORE') {
      bucket.missMs += event.durationMs ?? 0;
      bucket.stores += 1;
      bucket.metrics.avgMissMs = bucket.missMs / bucket.stores;
    }
  }

  async flush(): Promise<void> {
    if (this.buckets.size === 0) return;
    const currentMinute = Math.floor(this.clock.now() / MINUTE_MS) * MINUTE_MS;
    try {
      await this.repository.upsertMetrics([...this.buckets.values()].map((bucket) => bucket.metrics));
      this.dropBefore(currentMinute);
    } catch (error) {
      this.dropBefore(this.clock.now() - KEEP_UNSAVED_MS);
      this.onError(error);
    }
  }

  private bucketFor(source: string, start: number): Bucket {
    const id = `${source}|${start}`;
    let bucket = this.buckets.get(id);
    if (!bucket) {
      const metrics = {
        source,
        bucketStart: new Date(start).toISOString(),
        requests: 0,
        hits: 0,
        misses: 0,
        stale: 0,
        coalesced: 0,
        throttled: 0,
        errors: 0,
        evictions: 0,
      };
      bucket = { metrics, missMs: 0, stores: 0 };
      this.buckets.set(id, bucket);
    }
    return bucket;
  }

  private dropBefore(cutoff: number): void {
    for (const [id, bucket] of this.buckets) {
      if (Date.parse(bucket.metrics.bucketStart) < cutoff) this.buckets.delete(id);
    }
  }
}
