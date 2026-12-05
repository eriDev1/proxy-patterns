import { CacheEvent } from '../proxy/events/CacheEvent';
import { ICacheObserver } from '../proxy/events/ICacheObserver';
import { CacheEventRecord } from './HistoryRecords';
import { IHistoryStore } from './IHistoryStore';

const BATCH_SIZE = 200;
const MAX_BUFFERED = 5_000;

export class CacheEventRecorder implements ICacheObserver {
  private buffer: CacheEventRecord[] = [];
  private flushing = false;

  constructor(
    private readonly store: IHistoryStore,
    private readonly onError: (error: unknown) => void
  ) {}

  notify(event: CacheEvent): void {
    this.buffer.push({
      source: event.source,
      eventType: event.type,
      cacheKey: event.key,
      durationMs: event.durationMs,
      createdAt: new Date(event.at).toISOString(),
    });
    if (this.buffer.length > MAX_BUFFERED) {
      this.buffer.splice(0, this.buffer.length - MAX_BUFFERED);
    }
    if (this.buffer.length >= BATCH_SIZE) {
      void this.flush();
    }
  }

  async flush(): Promise<void> {
    if (this.flushing || this.buffer.length === 0) return;
    this.flushing = true;
    const batch = this.buffer.splice(0, this.buffer.length);
    try {
      await this.store.insertEvents(batch);
    } catch (error) {
      this.buffer.unshift(...batch.slice(-MAX_BUFFERED));
      this.onError(error);
    } finally {
      this.flushing = false;
    }
  }
}
