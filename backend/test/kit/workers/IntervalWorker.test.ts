import { describe, expect, it } from 'vitest';
import { IntervalWorker } from '../../../src/kit/workers/IntervalWorker';
import { FakeClock } from '../../fakes';

class SlowWorker extends IntervalWorker {
  release: () => void = () => undefined;
  started = 0;

  protected work(): Promise<number> {
    this.started += 1;
    return new Promise((resolve) => (this.release = () => resolve(3)));
  }
}

describe('IntervalWorker', () => {
  it('never runs twice at the same time and records each run', async () => {
    const worker = new SlowWorker(new FakeClock(), 1_000);
    const first = worker.runOnce();
    const overlapping = await worker.runOnce();
    worker.release();

    expect([await first, overlapping, worker.started]).toEqual([3, 0, 1]);
    expect(worker.status()).toMatchObject({ runs: 1, processed: 3, intervalMs: 1_000 });
  });
});
