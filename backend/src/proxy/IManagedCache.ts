import { EvictionPolicyName, IEvictionPolicy } from './eviction/IEvictionPolicy';
import { ICacheInvalidator } from './ICacheInvalidator';

export type CacheEntryStatus = 'fresh' | 'stale';

export interface CacheEntrySummary {
  key: string;
  status: CacheEntryStatus;
  storedAt: number;
  expiresAt: number;
  staleUntil: number;
  ttlRemainingMs: number;
}

export interface IManagedCache extends ICacheInvalidator {
  readonly evictionPolicy: EvictionPolicyName;
  describeEntries(): CacheEntrySummary[];
  useEvictionPolicy(policy: IEvictionPolicy): void;
}
