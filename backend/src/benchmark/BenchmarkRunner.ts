import { IDataFetcher } from '../proxy/IDataFetcher';
import { RateLimitExceededError } from '../proxy/rate-limit/RateLimitExceededError';
import { IClock } from '../shared/IClock';
import { LatencySummary, summarizeLatencies } from '../shared/LatencySummary';

export type BenchmarkMode = 'proxy' | 'direct';

export interface BenchmarkCounters {
  originCalls: number;
  hits: number;
  misses: number;
  coalesced: number;
  stale: number;
}

export interface BenchmarkPlan<TQuery, TResult> {
  mode: BenchmarkMode;
  fetcher: IDataFetcher<TQuery, TResult>;
  queries: readonly TQuery[];
  concurrency: number;
  readCounters: () => BenchmarkCounters;
}

export interface BenchmarkResult {
  mode: BenchmarkMode;
  requests: number;
  concurrency: number;
  durationMs: number;
  throughputRps: number;
  latency: LatencySummary;
  succeeded: number;
  failed: number;
  throttled: number;
  originCalls: number;
  cache: Omit<BenchmarkCounters, 'originCalls'>;
}

function difference(after: BenchmarkCounters, before: BenchmarkCounters): BenchmarkCounters {
  return {
    originCalls: after.originCalls - before.originCalls,
    hits: after.hits - before.hits,
    misses: after.misses - before.misses,
    coalesced: after.coalesced - before.coalesced,
    stale: after.stale - before.stale,
  };
}

export class BenchmarkRunner {
  constructor(private readonly clock: IClock) {}

  async run<TQuery, TResult>(plan: BenchmarkPlan<TQuery, TResult>): Promise<BenchmarkResult> {
    const before = plan.readCounters();
    const latencies: number[] = [];
    let failed = 0;
    let throttled = 0;
    let nextIndex = 0;

    const worker = async () => {
      while (nextIndex < plan.queries.length) {
        const query = plan.queries[nextIndex++];
        const startedAt = this.clock.now();
        try {
          await plan.fetcher.fetch(query);
        } catch (error) {
          failed += 1;
          if (error instanceof RateLimitExceededError) throttled += 1;
        } finally {
          latencies.push(this.clock.now() - startedAt);
        }
      }
    };

    const startedAt = this.clock.now();
    const workers = Math.max(1, Math.min(plan.concurrency, plan.queries.length));
    await Promise.all(Array.from({ length: workers }, worker));
    const durationMs = this.clock.now() - startedAt;

    const delta = difference(plan.readCounters(), before);
    const requests = plan.queries.length;
    return {
      mode: plan.mode,
      requests,
      concurrency: workers,
      durationMs,
      throughputRps: durationMs === 0 ? requests : (requests / durationMs) * 1000,
      latency: summarizeLatencies(latencies),
      succeeded: requests - failed,
      failed,
      throttled,
      originCalls: plan.mode === 'direct' ? requests : delta.originCalls,
      cache: { hits: delta.hits, misses: delta.misses, coalesced: delta.coalesced, stale: delta.stale },
    };
  }
}
