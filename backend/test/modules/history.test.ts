import { describe, expect, it } from 'vitest';
import { CacheEventType } from '../../src/kit/events/CacheEvent';
import { EventRecorder } from '../../src/modules/history/EventRecorder';
import { MinuteMetricsRecorder } from '../../src/modules/history/MinuteMetricsRecorder';
import { FakeClock, InMemoryHistory } from '../fakes';

const event = (type: CacheEventType, at: number, durationMs?: number) => ({
  id: at,
  type,
  source: 'books',
  key: 'books:',
  at,
  durationMs,
});

describe('EventRecorder', () => {
  it('buffers events, writes them in one batch and retries after a failure', async () => {
    const history = new InMemoryHistory();
    const errors: unknown[] = [];
    const recorder = new EventRecorder(history, (error) => errors.push(error));
    recorder.notify(event('MISS', 0));
    recorder.notify(event('STORE', 10, 900));
    history.failNext = true;
    await recorder.flush();
    await recorder.flush();

    expect(errors).toHaveLength(1);
    expect(history.recorded.map((row) => [row.eventType, row.durationMs])).toEqual([
      ['MISS', undefined],
      ['STORE', 900],
    ]);
  });
});

describe('MinuteMetricsRecorder', () => {
  it('groups events per source and minute and forgets finished minutes', async () => {
    const history = new InMemoryHistory();
    const clock = new FakeClock();
    const recorder = new MinuteMetricsRecorder(history, clock, () => undefined);
    recorder.notify(event('MISS', 1_000));
    recorder.notify(event('STORE', 2_000, 1_500));
    recorder.notify(event('HIT', 3_000));
    recorder.notify(event('HIT', 61_000));
    clock.advance(61_000);
    await recorder.flush();
    recorder.notify(event('COALESCED', 62_000));
    await recorder.flush();

    expect(history.metrics).toEqual([
      expect.objectContaining({
        bucketStart: new Date(0).toISOString(),
        requests: 2,
        hits: 1,
        misses: 1,
        avgMissMs: 1_500,
      }),
      expect.objectContaining({ bucketStart: new Date(60_000).toISOString(), requests: 2, hits: 1, coalesced: 1 }),
    ]);
  });
});
