import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { BenchmarkService } from '../../src/modules/benchmark/BenchmarkService';
import { buildWorkload } from '../../src/modules/benchmark/workload';
import { BenchmarkRun } from '../../src/modules/history/types';
import { LibraryFetcher } from '../../src/modules/library/LibraryFetcher';
import { InMemoryLibrary, testContext } from '../fakes';

const options = {
  requests: 50,
  concurrency: 5,
  uniqueQueries: 5,
  distribution: 'zipf' as const,
  seed: 42,
  coldStart: true,
};

describe('workload', () => {
  it('is deterministic for a seed and skewed towards popular terms', () => {
    const queries = buildWorkload(options);

    expect(buildWorkload(options)).toEqual(queries);
    expect(new Set(queries).size).toBeLessThanOrEqual(5);
    expect(queries.filter((query) => query === 'the').length).toBeGreaterThan(
      queries.filter((query) => query === 'code').length
    );
  });
});

describe('BenchmarkService', () => {
  it('compares the proxy chain with the slow origin and saves both runs', async () => {
    const { context, clock } = testContext('library');
    const repository = new InMemoryLibrary();
    const source = new ProxyChain(
      { name: 'library', label: '', description: '' },
      new LibraryFetcher(repository),
      context
    )
      .delay(100)
      .metrics('origin')
      .cache({ ttlMs: 60_000 })
      .metrics('edge')
      .build();
    const runs: BenchmarkRun[] = [];
    const service = new BenchmarkService(
      source,
      async (run) => {
        runs.push(run);
      },
      clock
    );

    const proxy = await service.run({ ...options, mode: 'proxy' });
    const direct = await service.run({ ...options, mode: 'direct' });

    const distinct = new Set(buildWorkload(options)).size;
    expect(proxy).toMatchObject({ requests: 50, failed: 0, originCalls: distinct, misses: distinct });
    expect(proxy.hits + proxy.coalesced).toBe(50 - distinct);
    expect(direct.originCalls).toBe(50);
    expect(runs).toHaveLength(2);
  });
});
