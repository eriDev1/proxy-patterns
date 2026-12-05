import { describe, expect, it } from 'vitest';
import { CacheWarmer, Warmable } from '../../../src/kit/workers/CacheWarmer';
import { FakeClock } from '../../fakes';

class FakeSource implements Warmable {
  readonly calls: [number, number][] = [];

  constructor(
    readonly name: string,
    private readonly due: number
  ) {}

  refreshExpiring(withinMs: number, minHits: number): number {
    this.calls.push([withinMs, minHits]);
    return this.due;
  }
}

describe('CacheWarmer', () => {
  it('asks every source to refresh what is about to expire and keeps a tally', async () => {
    const clock = new FakeClock();
    const sources = [new FakeSource('catalog', 2), new FakeSource('library', 1)];
    const warmer = new CacheWarmer(sources, clock, { intervalMs: 5_000, aheadMs: 15_000, minHits: 1 });

    clock.advance(42);
    await warmer.runOnce();
    await warmer.runOnce();

    expect(sources[0].calls).toEqual([
      [15_000, 1],
      [15_000, 1],
    ]);
    expect(warmer.status()).toMatchObject({ runs: 2, prefetched: 6, lastRunAt: 42 });
  });
});
