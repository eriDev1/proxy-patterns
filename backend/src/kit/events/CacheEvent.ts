export const CACHE_EVENT_TYPES = [
  'HIT',
  'MISS',
  'STALE',
  'REFRESH',
  'PREFETCH',
  'COALESCED',
  'STORE',
  'EXPIRED',
  'EVICT',
  'INVALIDATE',
  'THROTTLED',
  'DENIED',
  'ERROR',
] as const;

export type CacheEventType = (typeof CACHE_EVENT_TYPES)[number];

export interface CacheEvent {
  type: CacheEventType;
  source: string;
  key: string;
  at: number;
  durationMs?: number;
}

export interface RecordedEvent extends CacheEvent {
  id: number;
}

export interface CacheObserver {
  notify(event: RecordedEvent): void;
}
