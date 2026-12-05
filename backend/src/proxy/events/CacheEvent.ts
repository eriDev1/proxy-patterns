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
  | 'ERROR';

export const CACHE_EVENT_TYPES: readonly CacheEventType[] = [
  'HIT',
  'MISS',
  'STALE',
  'REFRESH',
  'COALESCED',
  'STORE',
  'EXPIRED',
  'EVICT',
  'INVALIDATE',
  'THROTTLED',
  'ERROR',
];

export interface CacheEvent {
  type: CacheEventType;
  source: string;
  key: string;
  at: number;
  durationMs?: number;
}
