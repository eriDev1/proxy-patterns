import { CacheEntrySummary, IManagedCache } from './IManagedCache';

export class CacheRegistry {
  private readonly caches = new Map<string, IManagedCache>();

  register(cache: IManagedCache): void {
    this.caches.set(cache.source, cache);
  }

  sources(): string[] {
    return [...this.caches.keys()];
  }

  entries(): CacheEntrySummary[] {
    return [...this.caches.values()]
      .flatMap((cache) => cache.describeEntries())
      .sort((a, b) => b.storedAt - a.storedAt);
  }

  invalidate(source: string): boolean {
    const cache = this.caches.get(source);
    cache?.invalidate();
    return cache !== undefined;
  }

  invalidateAll(): void {
    for (const cache of this.caches.values()) {
      cache.invalidate();
    }
  }
}
