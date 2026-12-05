import { CacheObserver, RecordedEvent } from '../../kit/events/CacheEvent';
import { HistoryRepository } from './HistoryRepository';
import { EventRecord } from './types';

const BATCH_SIZE = 200;
const MAX_BUFFERED = 5_000;

export class EventRecorder implements CacheObserver {
  private buffer: EventRecord[] = [];
  private flushing = false;

  constructor(
    private readonly repository: HistoryRepository,
    private readonly onError: (error: unknown) => void
  ) {}

  notify(event: RecordedEvent): void {
    this.buffer.push({
      source: event.source,
      eventType: event.type,
      cacheKey: event.key,
      durationMs: event.durationMs,
      createdAt: new Date(event.at).toISOString(),
    });
    this.buffer = this.buffer.slice(-MAX_BUFFERED);
    if (this.buffer.length >= BATCH_SIZE) void this.flush();
  }

  async flush(): Promise<void> {
    if (this.flushing || this.buffer.length === 0) return;
    this.flushing = true;
    const batch = this.buffer;
    this.buffer = [];
    try {
      await this.repository.insertEvents(batch);
    } catch (error) {
      this.buffer = [...batch, ...this.buffer].slice(-MAX_BUFFERED);
      this.onError(error);
    } finally {
      this.flushing = false;
    }
  }
}
