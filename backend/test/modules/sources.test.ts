import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { SettingsChange } from '../../src/modules/history/types';
import { SourcesService } from '../../src/modules/sources/SourcesService';
import { CountingFetcher, testContext } from '../fakes';

describe('SourcesService', () => {
  it('configures a layer and records only the settings that changed', async () => {
    const recorded: SettingsChange[] = [];
    const source = new ProxyChain(
      { name: 'books', label: 'Books', description: '' },
      new CountingFetcher(),
      testContext().context
    )
      .cache({ ttlMs: 10_000 })
      .build();
    const service = new SourcesService(
      [source],
      async (changes) => {
        recorded.push(...changes);
      },
      { status: () => ({ intervalMs: 1, aheadMs: 1, minHits: 1, runs: 0, prefetched: 0 }) }
    );

    await service.configure('books', 0, { ttlMs: 2_000, maxEntries: 50, evictionPolicy: 'lfu' });

    expect(recorded.map(({ field, oldValue, newValue }) => [field, oldValue, newValue])).toEqual([
      ['ttlMs', '10000', '2000'],
      ['evictionPolicy', 'lru', 'lfu'],
    ]);
    await expect(service.configure('nope', 0, {})).rejects.toMatchObject({ statusCode: 404 });
  });
});
