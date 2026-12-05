import { FastifyInstance } from 'fastify';
import { BenchmarkMode, BenchmarkRunner } from '../benchmark/BenchmarkRunner';
import { BenchmarkRunRecord } from '../history/HistoryRecords';
import { Distribution, buildWorkload } from '../benchmark/workload';
import { BookPage, BookQuery } from '../catalog/BookQuery';
import { StatsCacheObserver } from '../proxy/events/StatsCacheObserver';
import { Source } from '../sources/Source';

export interface BenchmarkRouteDependencies {
  source: Source<BookQuery, BookPage>;
  stats: StatsCacheObserver;
  runner: BenchmarkRunner;
  saveRun: (run: BenchmarkRunRecord) => Promise<void>;
}

interface BenchmarkBody {
  mode: BenchmarkMode;
  requests: number;
  concurrency: number;
  uniqueQueries: number;
  distribution: Distribution;
  seed: number;
  coldStart: boolean;
}

const benchmarkBodySchema = {
  type: 'object',
  required: ['mode'],
  additionalProperties: false,
  properties: {
    mode: { type: 'string', enum: ['proxy', 'direct'] },
    requests: { type: 'integer', minimum: 10, maximum: 500, default: 100 },
    concurrency: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
    uniqueQueries: { type: 'integer', minimum: 1, maximum: 30, default: 10 },
    distribution: { type: 'string', enum: ['zipf', 'uniform'], default: 'zipf' },
    seed: { type: 'integer', minimum: 0, default: 42 },
    coldStart: { type: 'boolean', default: true },
  },
} as const;

export function registerBenchmarkRoutes(app: FastifyInstance, dependencies: BenchmarkRouteDependencies) {
  const { source, stats, runner, saveRun } = dependencies;
  let running = false;

  const readCounters = () => {
    const { counts } = stats.snapshot(source.name);
    return {
      originCalls: source.originMetrics.totalCalls,
      hits: counts.HIT,
      misses: counts.MISS,
      coalesced: counts.COALESCED,
      stale: counts.STALE,
    };
  };

  app.post<{ Body: BenchmarkBody }>(
    '/benchmark',
    { schema: { body: benchmarkBodySchema } },
    async (request, reply) => {
      if (running) {
        return reply.code(409).send({ error: 'A benchmark is already running' });
      }
      running = true;
      try {
        const body = request.body;
        const queries: BookQuery[] = buildWorkload(body).map((search) => ({ search, page: 1, pageSize: 10 }));
        if (body.mode === 'proxy' && body.coldStart) {
          source.cache.invalidate();
        }
        const result = await runner.run({
          mode: body.mode,
          fetcher: body.mode === 'proxy' ? source.fetcher : source.realFetcher,
          queries,
          concurrency: body.concurrency,
          readCounters,
        });
        await saveRun({
          mode: result.mode,
          requests: result.requests,
          concurrency: result.concurrency,
          uniqueQueries: body.uniqueQueries,
          distribution: body.distribution,
          seed: body.seed,
          durationMs: result.durationMs,
          throughputRps: result.throughputRps,
          avgMs: result.latency.avgMs,
          p50Ms: result.latency.p50Ms,
          p95Ms: result.latency.p95Ms,
          p99Ms: result.latency.p99Ms,
          originCalls: result.originCalls,
          hits: result.cache.hits,
          misses: result.cache.misses,
          coalesced: result.cache.coalesced,
          failed: result.failed,
          throttled: result.throttled,
        });
        return { ...result, distribution: body.distribution, uniqueQueries: body.uniqueQueries };
      } finally {
        running = false;
      }
    }
  );
}
