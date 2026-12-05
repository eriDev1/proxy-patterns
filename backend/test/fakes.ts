import { IClock } from '../src/domain/interfaces/IClock';
import { IDataFetcher } from '../src/domain/interfaces/IDataFetcher';
import { CacheEvent, CacheEventType } from '../src/cache/events/CacheEvent';
import { ICacheObserver } from '../src/cache/events/ICacheObserver';

export class FakeClock implements IClock {
  private current = 0;

  now(): number {
    return this.current;
  }

  advance(ms: number): void {
    this.current += ms;
  }
}

export interface SearchQuery {
  search: string;
}

export interface SearchResult {
  search: string;
  call: number;
}

export class CountingFetcher implements IDataFetcher<SearchQuery, SearchResult> {
  calls = 0;
  private gate: Promise<void> = Promise.resolve();
  private release: () => void = () => undefined;
  failNext = false;

  hold(): void {
    this.gate = new Promise((resolve) => {
      this.release = resolve;
    });
  }

  open(): void {
    this.release();
  }

  async fetch(query: SearchQuery): Promise<SearchResult> {
    this.calls += 1;
    const call = this.calls;
    await this.gate;
    if (this.failNext) {
      this.failNext = false;
      throw new Error('origin unavailable');
    }
    return { search: query.search, call };
  }
}

export class RecordingObserver implements ICacheObserver {
  readonly events: CacheEvent[] = [];

  notify(event: CacheEvent): void {
    this.events.push(event);
  }

  types(): CacheEventType[] {
    return this.events.map((event) => event.type);
  }

  count(type: CacheEventType): number {
    return this.events.filter((event) => event.type === type).length;
  }
}
