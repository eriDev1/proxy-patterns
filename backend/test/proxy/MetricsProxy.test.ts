import { describe, expect, it } from 'vitest';
import { MetricsProxy } from '../../src/proxy/MetricsProxy';
import { LatencyRecorder } from '../../src/proxy/metrics/LatencyRecorder';
import { summarizeLatencies } from '../../src/shared/LatencySummary';
import { CountingFetcher, FakeClock, SearchQuery, SearchResult } from '../fakes';
import { IDataFetcher } from '../../src/proxy/IDataFetcher';

class SlowFetcher implements IDataFetcher<SearchQuery, SearchResult> {
  constructor(
    private readonly clock: FakeClock,
    private readonly durations: number[]
  ) {}

  async fetch(query: SearchQuery): Promise<SearchResult> {
    this.clock.advance(this.durations.shift() ?? 0);
    return { search: query.search, call: 1 };
  }
}

describe('MetricsProxy', () => {
  it('records how long every call took and returns the result unchanged', async () => {
    const clock = new FakeClock();
    const recorder = new LatencyRecorder();
    const proxy = new MetricsProxy(new SlowFetcher(clock, [100, 300]), recorder, clock);

    const result = await proxy.fetch({ search: 'tolkien' });
    await proxy.fetch({ search: 'orwell' });

    expect(result).toEqual({ search: 'tolkien', call: 1 });
    expect(recorder.snapshot()).toMatchObject({ calls: 2, failures: 0, avgMs: 200, maxMs: 300 });
  });

  it('counts failures and rethrows them', async () => {
    const clock = new FakeClock();
    const recorder = new LatencyRecorder();
    const fetcher = new CountingFetcher();
    fetcher.failNext = true;
    const proxy = new MetricsProxy(fetcher, recorder, clock);

    await expect(proxy.fetch({ search: 'tolkien' })).rejects.toThrow('origin unavailable');
    expect(recorder.snapshot()).toMatchObject({ calls: 1, failures: 1 });
  });

  it('keeps only the most recent samples', () => {
    const recorder = new LatencyRecorder(3);
    [1, 2, 3, 100].forEach((value) => recorder.record(value, true));

    expect(recorder.snapshot()).toMatchObject({ calls: 4, count: 3, p50Ms: 3, maxMs: 100 });
  });
});

describe('summarizeLatencies', () => {
  it('computes nearest-rank percentiles', () => {
    const samples = Array.from({ length: 100 }, (_, index) => index + 1);

    expect(summarizeLatencies(samples)).toMatchObject({ p50Ms: 50, p95Ms: 95, p99Ms: 99, maxMs: 100, avgMs: 50.5 });
  });

  it('returns zeros for an empty sample set', () => {
    expect(summarizeLatencies([])).toEqual({ count: 0, avgMs: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0 });
  });
});
