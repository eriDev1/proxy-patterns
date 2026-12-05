import { CachedSource } from '../../kit/CachedSource';
import { Clock } from '../../kit/Clock';
import { DataFetcher } from '../../kit/DataFetcher';
import { RateLimitError } from '../../kit/RateLimitError';
import { HttpError } from '../../shared/HttpError';
import { BenchmarkRun } from '../history/types';
import { CatalogPage, CatalogQuery } from '../catalog/types';
import { WorkloadOptions, buildWorkload } from './workload';

export type BenchmarkMode = 'proxy' | 'direct';

export interface BenchmarkOptions extends WorkloadOptions {
  mode: BenchmarkMode;
  concurrency: number;
  coldStart: boolean;
}

type Counters = Record<'originCalls' | 'hits' | 'misses' | 'coalesced', number>;

export class BenchmarkService {
  private running = false;

  constructor(
    private readonly source: CachedSource<CatalogQuery, CatalogPage>,
    private readonly saveRun: (run: BenchmarkRun) => Promise<void>,
    private readonly clock: Clock
  ) {}

  async run(options: BenchmarkOptions): Promise<BenchmarkRun> {
    if (this.running) throw new HttpError(409, 'A benchmark is already running');
    this.running = true;
    try {
      if (options.coldStart) this.source.invalidate();
      const fetcher = options.mode === 'proxy' ? this.source.fetcher : this.source.innermost;
      const run = await this.measure(fetcher, options);
      await this.saveRun(run);
      return run;
    } finally {
      this.running = false;
    }
  }

  private async measure(
    fetcher: DataFetcher<CatalogQuery, CatalogPage>,
    options: BenchmarkOptions
  ): Promise<BenchmarkRun> {
    const queries = buildWorkload(options);
    const latencies: number[] = [];
    let failed = 0;
    let throttled = 0;
    let next = 0;
    const before = this.counters();

    const worker = async () => {
      while (next < queries.length) {
        const search = queries[next++];
        const startedAt = this.clock.now();
        try {
          await fetcher.fetch({ search, page: 1 });
        } catch (error) {
          failed += 1;
          if (error instanceof RateLimitError) throttled += 1;
        }
        latencies.push(this.clock.now() - startedAt);
      }
    };

    const startedAt = this.clock.now();
    const concurrency = Math.max(1, Math.min(options.concurrency, queries.length));
    await Promise.all(Array.from({ length: concurrency }, worker));
    const durationMs = this.clock.now() - startedAt;
    const after = this.counters();
    const delta = (key: keyof Counters) => after[key] - before[key];
    const sorted = latencies.sort((a, b) => a - b);
    const at = (fraction: number) => sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))] ?? 0;

    return {
      mode: options.mode,
      requests: queries.length,
      concurrency,
      uniqueQueries: options.uniqueQueries,
      distribution: options.distribution,
      seed: options.seed,
      durationMs,
      throughputRps: durationMs === 0 ? queries.length : (queries.length / durationMs) * 1000,
      avgMs: sorted.reduce((sum, value) => sum + value, 0) / Math.max(1, sorted.length),
      p50Ms: at(0.5),
      p95Ms: at(0.95),
      p99Ms: at(0.99),
      originCalls: options.mode === 'direct' ? queries.length : delta('originCalls'),
      hits: delta('hits'),
      misses: delta('misses'),
      coalesced: delta('coalesced'),
      failed,
      throttled,
    };
  }

  private counters(): Counters {
    const layers = this.source.describe().layers;
    const cache = layers.find((layer) => layer.kind === 'CacheProxy')?.stats ?? {};
    const origin = layers.find((layer) => layer.label === 'origin')?.stats ?? {};
    return {
      originCalls: origin.calls ?? 0,
      hits: cache.hits ?? 0,
      misses: cache.misses ?? 0,
      coalesced: cache.coalesced ?? 0,
    };
  }
}
