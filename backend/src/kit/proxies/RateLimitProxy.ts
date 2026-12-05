import { FetcherProxy } from '../FetcherProxy';
import { RateLimitError } from '../RateLimitError';
import { Query } from '../cache/cacheKey';

type RateLimitSettings = { requestsPerSecond: number; burst: number };

export class RateLimitProxy<TQuery extends Query<TQuery>, TResult> extends FetcherProxy<
  TQuery,
  TResult,
  RateLimitSettings
> {
  protected readonly definitions = [
    { key: 'requestsPerSecond', label: 'Requests per second', min: 1, max: 100, unit: '/s' },
    { key: 'burst', label: 'Burst', min: 1, max: 200 },
  ];
  private tokens = this.settings.burst;
  private refilledAt = this.context.clock.now();

  fetch(query: TQuery): Promise<TResult> {
    this.refill();
    if (this.tokens < 1) {
      this.emit('THROTTLED', this.keyOf(query));
      const retryAfterMs = Math.ceil(((1 - this.tokens) / this.settings.requestsPerSecond) * 1000);
      return Promise.reject(new RateLimitError(this.context.source, retryAfterMs));
    }
    this.tokens -= 1;
    return this.inner.fetch(query);
  }

  protected stats(): Record<string, number> {
    this.refill();
    return { tokens: Math.floor(this.tokens), throttled: this.count('THROTTLED') };
  }

  protected applySettings(): void {
    this.tokens = Math.min(this.tokens, this.settings.burst);
  }

  private refill(): void {
    const now = this.context.clock.now();
    const refilled = ((now - this.refilledAt) / 1000) * this.settings.requestsPerSecond;
    this.tokens = Math.min(this.settings.burst, this.tokens + refilled);
    this.refilledAt = now;
  }
}
