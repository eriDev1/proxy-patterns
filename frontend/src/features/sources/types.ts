export type SourceName = 'books' | 'openlibrary' | 'works'

export type EvictionPolicyName = 'lru' | 'lfu' | 'fifo'

export type CacheEventType =
  | 'HIT'
  | 'MISS'
  | 'STALE'
  | 'REFRESH'
  | 'COALESCED'
  | 'STORE'
  | 'EXPIRED'
  | 'EVICT'
  | 'INVALIDATE'
  | 'THROTTLED'
  | 'ERROR'

export interface CacheEvent {
  id: number
  type: CacheEventType
  source: string
  key: string
  at: number
  durationMs?: number
}

export interface LatencySnapshot {
  calls: number
  failures: number
  count: number
  avgMs: number
  p50Ms: number
  p95Ms: number
  p99Ms: number
  maxMs: number
}

export interface SourceSettings {
  ttlMs: number
  maxEntries: number
  staleWhileRevalidateMs: number
  evictionPolicy: EvictionPolicyName
  latencyMs: number | null
  requestsPerSecond: number
  burst: number
}

export type SettingsPatch = Partial<Omit<SourceSettings, 'latencyMs'>> & {
  latencyMs?: number
}

export interface SourceStats {
  counts: Record<CacheEventType, number>
  requests: number
  hitRatio: number
  avgMissMs: number
}

export interface TokenBucketState {
  tokens: number
  capacity: number
  refillPerSecond: number
}

export interface SourceSummary {
  name: SourceName
  label: string
  description: string
  layers: string[]
  settings: SourceSettings
  stats: SourceStats
  edge: LatencySnapshot
  origin: LatencySnapshot
  bucket: TokenBucketState
  entries: number
}

export interface CacheEntry {
  key: string
  status: 'fresh' | 'stale'
  storedAt: number
  expiresAt: number
  staleUntil: number
  ttlRemainingMs: number
}
