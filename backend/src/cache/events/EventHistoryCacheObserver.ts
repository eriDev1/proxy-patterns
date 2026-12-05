import { CacheEvent } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export interface RecordedCacheEvent extends CacheEvent {
  id: number;
}

export class EventHistoryCacheObserver implements ICacheObserver {
  private events: RecordedCacheEvent[] = [];
  private nextId = 1;

  constructor(private readonly capacity = 100) {}

  notify(event: CacheEvent): void {
    this.events.push({ ...event, id: this.nextId++ });
    if (this.events.length > this.capacity) {
      this.events.shift();
    }
  }

  list(afterId = 0): RecordedCacheEvent[] {
    return this.events.filter((event) => event.id > afterId).reverse();
  }

  reset(): void {
    this.events = [];
  }
}
