import { CacheEntry } from './CacheEntry';
import { CacheSettings } from '../CacheSettings';
import { ICacheStore } from './ICacheStore';

export class InMemoryCacheStore<T> implements ICacheStore<T> {
  private readonly entries = new Map<string, CacheEntry<T>>();

  constructor(private readonly settings: CacheSettings) {}

  get(key: string): CacheEntry<T> | undefined {
    const entry = this.entries.get(key);
    if (entry) {
      this.markAsRecentlyUsed(entry);
    }
    return entry;
  }

  set(entry: CacheEntry<T>): string[] {
    this.markAsRecentlyUsed(entry);
    return this.evictOverflow();
  }

  delete(key: string): boolean {
    return this.entries.delete(key);
  }

  clear(): number {
    const removed = this.entries.size;
    this.entries.clear();
    return removed;
  }

  list(): CacheEntry<T>[] {
    return [...this.entries.values()];
  }

  private markAsRecentlyUsed(entry: CacheEntry<T>): void {
    this.entries.delete(entry.key);
    this.entries.set(entry.key, entry);
  }

  private evictOverflow(): string[] {
    const evicted: string[] = [];
    for (const key of this.entries.keys()) {
      if (this.entries.size <= this.settings.maxEntries) break;
      this.entries.delete(key);
      evicted.push(key);
    }
    return evicted;
  }
}
