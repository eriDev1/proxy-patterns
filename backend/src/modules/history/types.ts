export interface EventRecord {
  source: string;
  eventType: string;
  cacheKey: string;
  durationMs?: number;
  createdAt: string;
}

export interface StoredEvent {
  id: number;
  type: string;
  source: string;
  key: string;
  at: number;
  durationMs?: number;
}

export interface EventPage {
  items: StoredEvent[];
  nextCursor: number | null;
}

export interface EventPageQuery {
  cursor?: number;
  before?: number;
  source?: string;
  type?: string;
  limit: number;
}

export interface MinuteMetrics {
  source: string;
  bucketStart: string;
  requests: number;
  hits: number;
  misses: number;
  stale: number;
  coalesced: number;
  throttled: number;
  errors: number;
  evictions: number;
  avgMissMs?: number;
}

export interface KeyStats {
  source: string;
  cacheKey: string;
  requests: number;
  servedFromCache: number;
  misses: number;
  avgMissMs?: number;
  lastSeen: string;
}

export interface BenchmarkRun {
  mode: string;
  requests: number;
  concurrency: number;
  uniqueQueries: number;
  distribution: string;
  seed: number;
  durationMs: number;
  throughputRps: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  originCalls: number;
  hits: number;
  misses: number;
  coalesced: number;
  failed: number;
  throttled: number;
  createdAt?: string;
}

export interface SettingsChange {
  source: string;
  field: string;
  oldValue: string;
  newValue: string;
  changedAt?: string;
}
