import { CacheEvent } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export interface RecordedCacheEvent extends CacheEvent {
  id: number;
}

export type CacheEventListener = (event: RecordedCacheEvent) => void;

export class EventHistoryCacheObserver implements ICacheObserver {
  private events: RecordedCacheEvent[] = [];
  private readonly listeners = new Set<CacheEventListener>();
  private nextId = 1;

  constructor(private readonly capacity = 500) {}

  notify(event: CacheEvent): void {
    const recorded = { ...event, id: this.nextId++ };
    this.events.push(recorded);
    if (this.events.length > this.capacity) {
      this.events.shift();
    }
    for (const listener of this.listeners) {
      listener(recorded);
    }
  }

  list(afterId = 0, source?: string, limit = this.capacity): RecordedCacheEvent[] {
    return this.events
      .filter((event) => event.id > afterId && (!source || event.source === source))
      .reverse()
      .slice(0, limit);
  }

  subscribe(listener: CacheEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  reset(source?: string): void {
    this.events = source ? this.events.filter((event) => event.source !== source) : [];
  }
}
