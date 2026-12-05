import { describe, expect, it } from 'vitest';
import { RateLimitProxy } from '../../src/proxy/RateLimitProxy';
import { RateLimitExceededError } from '../../src/proxy/rate-limit/RateLimitExceededError';
import { RateLimitSettings } from '../../src/proxy/rate-limit/RateLimitSettings';
import { TokenBucket } from '../../src/proxy/rate-limit/TokenBucket';
import { CountingFetcher, FakeClock, RecordingObserver } from '../fakes';

function setup(requestsPerSecond: number, burst: number) {
  const clock = new FakeClock();
  const fetcher = new CountingFetcher();
  const observer = new RecordingObserver();
  const settings = new RateLimitSettings({ requestsPerSecond, burst });
  const bucket = new TokenBucket(settings, clock);
  const proxy = new RateLimitProxy({ source: 'openlibrary', inner: fetcher, bucket, clock, observers: [observer] });
  return { clock, fetcher, observer, settings, bucket, proxy };
}

describe('TokenBucket', () => {
  it('allows a burst and then refills over time', () => {
    const { clock, bucket } = setup(2, 3);

    expect([bucket.tryRemoveToken(), bucket.tryRemoveToken(), bucket.tryRemoveToken()]).toEqual([true, true, true]);
    expect(bucket.tryRemoveToken()).toBe(false);
    expect(bucket.retryAfterMs()).toBe(500);

    clock.advance(500);
    expect(bucket.tryRemoveToken()).toBe(true);
  });

  it('never stores more tokens than the burst size', () => {
    const { clock, bucket } = setup(10, 2);
    clock.advance(60_000);

    expect(bucket.snapshot().tokens).toBe(2);
  });
});

describe('RateLimitProxy', () => {
  it('passes calls through while tokens are available', async () => {
    const { fetcher, proxy } = setup(1, 2);
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'b' });

    expect(fetcher.calls).toBe(2);
  });

  it('rejects with a 429 error and emits THROTTLED once the bucket is empty', async () => {
    const { fetcher, observer, proxy } = setup(1, 1);
    await proxy.fetch({ search: 'a' });

    const rejection = proxy.fetch({ search: 'b' });
    await expect(rejection).rejects.toBeInstanceOf(RateLimitExceededError);
    await expect(rejection).rejects.toMatchObject({ statusCode: 429, retryAfterMs: 1_000 });
    expect(fetcher.calls).toBe(1);
    expect(observer.events[0]).toMatchObject({ type: 'THROTTLED', source: 'openlibrary', key: 'openlibrary:search=b' });
  });

  it('applies updated limits immediately', async () => {
    const { settings, clock, proxy, fetcher } = setup(1, 1);
    await proxy.fetch({ search: 'a' });
    settings.update({ requestsPerSecond: 10 });
    clock.advance(100);
    await proxy.fetch({ search: 'b' });

    expect(fetcher.calls).toBe(2);
  });
});
