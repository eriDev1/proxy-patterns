export const SOURCE_NAMES = [
  'catalog',
  'book',
  'library',
  'text',
  'bookmarks',
] as const

export type SourceName = (typeof SOURCE_NAMES)[number]

export type CacheEventType =
  | 'HIT'
  | 'MISS'
  | 'STALE'
  | 'REFRESH'
  | 'PREFETCH'
  | 'COALESCED'
  | 'STORE'
  | 'EXPIRED'
  | 'EVICT'
  | 'INVALIDATE'
  | 'THROTTLED'
  | 'DENIED'
  | 'ERROR'

export interface CacheEvent {
  id: number
  type: CacheEventType
  source: string
  key: string
  at: number
  durationMs?: number
}

export interface Setting {
  key: string
  label: string
  value: number | string
  min?: number
  max?: number
  step?: number
  unit?: string
  options?: string[]
}

export interface Layer {
  kind: string
  label: string
  stats: Partial<Record<string, number>>
  settings: Setting[]
}

export interface SourceDescription {
  name: SourceName
  label: string
  description: string
  origin: string
  layers: Layer[]
}

export interface WarmerStatus {
  intervalMs: number
  aheadMs: number
  minHits: number
  runs: number
  prefetched: number
  lastRunAt?: number
}

export interface CacheEntry {
  key: string
  storedAt: number
  expiresAt: number
  staleUntil: number
}
