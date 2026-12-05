export interface MinuteMetrics {
  source: string
  bucketStart: string
  requests: number
  hits: number
  misses: number
  stale: number
  coalesced: number
  throttled: number
  errors: number
  evictions: number
  avgMissMs: number | null
}

export interface CacheKeyStats {
  source: string
  cacheKey: string
  requests: number
  servedFromCache: number
  misses: number
  avgMissMs: number | null
  lastSeen: string
}

export interface BenchmarkRunRecord {
  mode: 'proxy' | 'direct'
  requests: number
  concurrency: number
  uniqueQueries: number
  distribution: string
  seed: number
  durationMs: number
  throughputRps: number
  avgMs: number
  p50Ms: number
  p95Ms: number
  p99Ms: number
  originCalls: number
  hits: number
  misses: number
  coalesced: number
  failed: number
  throttled: number
  createdAt: string
}

export interface SettingsChange {
  source: string
  field: string
  oldValue: string
  newValue: string
  changedAt: string
}
