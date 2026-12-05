import { FetcherProxy } from '../FetcherProxy';
import { Query } from '../cache/cacheKey';

type LatencySettings = { delayMs: number };

export class LatencyProxy<TQuery extends Query<TQuery>, TResult> extends FetcherProxy<
  TQuery,
  TResult,
  LatencySettings
> {
  protected readonly definitions = [{ key: 'delayMs', label: 'Simulated latency', max: 10_000, step: 100, unit: 'ms' }];

  async fetch(query: TQuery): Promise<TResult> {
    await this.context.clock.sleep(this.settings.delayMs);
    return this.inner.fetch(query);
  }

  protected stats(): Record<string, number> {
    return {};
  }
}
