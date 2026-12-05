import { CacheEvent } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export class CompositeCacheObserver implements ICacheObserver {
  constructor(private readonly observers: readonly ICacheObserver[]) {}

  notify(event: CacheEvent): void {
    for (const observer of this.observers) {
      observer.notify(event);
    }
  }
}
