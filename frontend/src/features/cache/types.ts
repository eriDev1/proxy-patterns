export type CacheEventType =
  | 'HIT'
  | 'MISS'
  | 'COALESCED'
  | 'STORE'
  | 'EXPIRED'
  | 'EVICT'
  | 'INVALIDATE'

export interface CacheEvent {
  id: number
  type: CacheEventType
  key: string
  at: number
  durationMs?: number
}

export interface CacheSettings {
  ttlMs: number
  maxEntries: number
  latencyMs: number
}

export interface CacheStats {
  counts: Record<CacheEventType, number>
  hitRatio: number
  avgMissMs: number
}

export interface CacheOverview {
  settings: CacheSettings
  stats: CacheStats
}

export interface CacheEntry {
  key: string
  storedAt: number
  expiresAt: number
  ttlRemainingMs: number
}
