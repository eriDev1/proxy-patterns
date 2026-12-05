export interface CacheEntry<T> {
  key: string;
  value: T;
  storedAt: number;
  expiresAt: number;
}
