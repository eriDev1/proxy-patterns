import { ICacheInvalidator } from './ICacheInvalidator';

export interface CacheEntrySummary {
  key: string;
  storedAt: number;
  expiresAt: number;
  ttlRemainingMs: number;
}

export interface IManagedCache extends ICacheInvalidator {
  describeEntries(): CacheEntrySummary[];
}
