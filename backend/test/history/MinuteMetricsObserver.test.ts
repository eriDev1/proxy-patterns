import { describe, expect, it } from 'vitest';
import { MinuteMetricsObserver } from '../../src/history/MinuteMetricsObserver';
import { CacheEventType } from '../../src/proxy/events/CacheEvent';
import { FakeClock, InMemoryHistoryStore } from '../fakes';

function setup() {
  const clock = new FakeClock();
  const store = new InMemoryHistoryStore();
  const errors: unknown[] = [];
  const observer = new MinuteMetricsObserver(store, clock, (error) => errors.push(error));
  const emit = (type: CacheEventType, at: number, durationMs?: number) =>
    observer.notify({ type, source: 'books', key: 'books:', at, durationMs });
  return { clock, store, errors, observer, emit };
}

describe('MinuteMetricsObserver', () => {
  it('groups events into one row per source and minute', async () => {
    const { store, observer, emit, clock } = setup();
    emit('MISS', 1_000);
    emit('STORE', 2_000, 1_500);
    emit('HIT', 3_000);
    emit('COALESCED', 4_000);
    emit('HIT', 61_000);
    clock.advance(61_000);
    await observer.flush();

    expect(store.metrics).toEqual([
      expect.objectContaining({ bucketStart: new Date(0).toISOString(), requests: 3, hits: 1, misses: 1, coalesced: 1, avgMissMs: 1_500 }),
      expect.objectContaining({ bucketStart: new Date(60_000).toISOString(), requests: 1, hits: 1 }),
    ]);
  });

  it('keeps updating the current minute and forgets finished minutes', async () => {
    const { store, observer, emit, clock } = setup();
    emit('HIT', 1_000);
    await observer.flush();
    emit('HIT', 2_000);
    await observer.flush();
    clock.advance(60_000);
    await observer.flush();
    emit('HIT', 61_000);
    await observer.flush();

    expect(store.metrics.map((row) => [row.bucketStart, row.hits])).toEqual([
      [new Date(0).toISOString(), 2],
      [new Date(60_000).toISOString(), 1],
    ]);
  });

  it('keeps the data and reports the error when saving fails', async () => {
    const { store, observer, emit, errors } = setup();
    emit('MISS', 1_000);
    store.failNext = true;
    await observer.flush();
    await observer.flush();

    expect(errors).toHaveLength(1);
    expect(store.metrics[0]).toMatchObject({ misses: 1 });
  });
});
