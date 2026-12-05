import { ICacheInvalidator } from '../domain/interfaces/ICacheInvalidator';

export interface CacheEntrySummary {
  source: string;
  key: string;
  storedAt: number;
  expiresAt: number;
  ttlRemainingMs: number;
}

export interface IManagedCache extends ICacheInvalidator {
  readonly source: string;
  describeEntries(): CacheEntrySummary[];
}
