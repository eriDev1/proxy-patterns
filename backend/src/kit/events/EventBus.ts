import { CacheEvent, CacheObserver, RecordedEvent } from './CacheEvent';

export class EventBus {
  private readonly observers = new Set<CacheObserver>();
  private events: RecordedEvent[] = [];
  private nextId = 1;

  constructor(private readonly capacity = 500) {}

  subscribe(observer: CacheObserver): () => void {
    this.observers.add(observer);
    return () => this.observers.delete(observer);
  }

  publish(event: CacheEvent): void {
    const recorded = { ...event, id: this.nextId++ };
    this.events.push(recorded);
    if (this.events.length > this.capacity) this.events.shift();
    for (const observer of this.observers) observer.notify(recorded);
  }

  recent(afterId = 0, source?: string, limit = this.capacity): RecordedEvent[] {
    return this.events
      .filter((event) => event.id > afterId && (!source || event.source === source))
      .reverse()
      .slice(0, limit);
  }

  forget(source: string): void {
    this.events = this.events.filter((event) => event.source !== source);
  }
}
