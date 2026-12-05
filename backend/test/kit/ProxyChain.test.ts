import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { CountingFetcher, testContext } from '../fakes';

function buildChain() {
  const setup = testContext();
  const origin = new CountingFetcher();
  const source = new ProxyChain({ name: 'books', label: 'Books', description: 'test' }, origin, setup.context)
    .delay(1_000)
    .metrics('origin')
    .rateLimit(1, 1)
    .cache({ ttlMs: 60_000 })
    .metrics('edge')
    .build();
  return { setup, origin, source };
}

describe('ProxyChain', () => {
  it('wraps the origin from the inside out and lists layers outermost first', () => {
    const { source } = buildChain();

    expect(source.describe().layers.map((layer) => `${layer.kind}:${layer.label}`)).toEqual([
      'MetricsProxy:edge',
      'CacheProxy:cache',
      'RateLimitProxy:protection',
      'MetricsProxy:origin',
      'LatencyProxy:slow origin',
    ]);
    expect(source.describe().origin).toBe('CountingFetcher');
  });

  it('is transparent and lets cache hits bypass the rate limit', async () => {
    const { source, origin, setup } = buildChain();
    const first = await source.fetcher.fetch({ search: 'tolkien' });
    const results = await Promise.all([1, 2, 3].map(() => source.fetcher.fetch({ search: 'tolkien' })));

    expect(results).toEqual([first, first, first]);
    expect(origin.calls).toBe(1);
    expect(setup.clock.slept).toEqual([1_000]);
    expect(setup.count('THROTTLED')).toBe(0);
  });

  it('configures any layer polymorphically by index', () => {
    const { source } = buildChain();
    source.configure(4, { delayMs: 200 });
    source.configure(1, { ttlMs: 5_000 });

    const settings = source
      .describe()
      .layers.flatMap((layer) => layer.settings.map((setting) => [setting.key, setting.value]));
    expect(settings).toContainEqual(['delayMs', 200]);
    expect(settings).toContainEqual(['ttlMs', 5_000]);
    expect(source.configure(9, {})).toBe(false);
  });
});
