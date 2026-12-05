export type CacheEventType =
  | 'HIT'
  | 'MISS'
  | 'COALESCED'
  | 'STORE'
  | 'EXPIRED'
  | 'EVICT'
  | 'INVALIDATE';

export interface CacheEvent {
  type: CacheEventType;
  key: string;
  at: number;
  durationMs?: number;
}
