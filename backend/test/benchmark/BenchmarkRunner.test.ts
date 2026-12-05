import { describe, expect, it } from 'vitest';
import { BenchmarkRunner } from '../../src/benchmark/BenchmarkRunner';
import { IDataFetcher } from '../../src/proxy/IDataFetcher';
import { RateLimitExceededError } from '../../src/proxy/rate-limit/RateLimitExceededError';
import { FakeClock } from '../fakes';

class ScriptedFetcher implements IDataFetcher<number, number> {
  active = 0;
  peak = 0;

  async fetch(query: number): Promise<number> {
    this.active += 1;
    this.peak = Math.max(this.peak, this.active);
    await new Promise((resolve) => setTimeout(resolve, 1));
    this.active -= 1;
    if (query === 0) throw new RateLimitExceededError('books', 100);
    if (query < 0) throw new Error('boom');
    return query;
  }
}

describe('BenchmarkRunner', () => {
  const counters = { originCalls: 0, hits: 0, misses: 0, coalesced: 0, stale: 0 };

  it('respects the concurrency limit and counts failures by kind', async () => {
    const fetcher = new ScriptedFetcher();
    const result = await new BenchmarkRunner(new FakeClock()).run({
      mode: 'proxy',
      fetcher,
      queries: [1, 2, 0, -1, 3, 4],
      concurrency: 2,
      readCounters: () => counters,
    });

    expect(fetcher.peak).toBe(2);
    expect(result).toMatchObject({ requests: 6, concurrency: 2, succeeded: 4, failed: 2, throttled: 1 });
    expect(result.latency.count).toBe(6);
  });

  it('reports the difference in cache counters during the run', async () => {
    let reads = 0;
    const result = await new BenchmarkRunner(new FakeClock()).run({
      mode: 'proxy',
      fetcher: new ScriptedFetcher(),
      queries: [1, 2],
      concurrency: 1,
      readCounters: () => (reads++ === 0 ? counters : { originCalls: 1, hits: 1, misses: 1, coalesced: 0, stale: 0 }),
    });

    expect(result.originCalls).toBe(1);
    expect(result.cache).toEqual({ hits: 1, misses: 1, coalesced: 0, stale: 0 });
  });

  it('counts every request as an origin call in direct mode', async () => {
    const result = await new BenchmarkRunner(new FakeClock()).run({
      mode: 'direct',
      fetcher: new ScriptedFetcher(),
      queries: [1, 2, 3],
      concurrency: 3,
      readCounters: () => counters,
    });

    expect(result.originCalls).toBe(3);
  });
});
