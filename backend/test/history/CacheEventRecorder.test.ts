import { describe, expect, it } from 'vitest';
import { CacheEventRecorder } from '../../src/history/CacheEventRecorder';
import { InMemoryHistoryStore } from '../fakes';

describe('CacheEventRecorder', () => {
  it('buffers events and writes them in one batch', async () => {
    const store = new InMemoryHistoryStore();
    const recorder = new CacheEventRecorder(store, () => undefined);
    recorder.notify({ type: 'MISS', source: 'works', key: 'works:workId=OL1W', at: 0 });
    recorder.notify({ type: 'STORE', source: 'works', key: 'works:workId=OL1W', at: 10, durationMs: 900 });

    expect(store.events).toHaveLength(0);
    await recorder.flush();
    expect(store.events.map((event) => [event.eventType, event.durationMs])).toEqual([
      ['MISS', undefined],
      ['STORE', 900],
    ]);
  });

  it('keeps events after a failed write and retries them', async () => {
    const store = new InMemoryHistoryStore();
    const errors: unknown[] = [];
    const recorder = new CacheEventRecorder(store, (error) => errors.push(error));
    recorder.notify({ type: 'HIT', source: 'books', key: 'books:', at: 0 });
    store.failNext = true;
    await recorder.flush();
    await recorder.flush();

    expect(errors).toHaveLength(1);
    expect(store.events).toHaveLength(1);
  });
});
