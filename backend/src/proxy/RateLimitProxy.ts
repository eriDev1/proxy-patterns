import { IClock } from '../shared/IClock';
import { IDataFetcher } from './IDataFetcher';
import { CacheableQuery, buildCacheKey } from './cacheKey';
import { ICacheObserver } from './events/ICacheObserver';
import { RateLimitExceededError } from './rate-limit/RateLimitExceededError';
import { TokenBucket } from './rate-limit/TokenBucket';

export interface RateLimitProxyDependencies<TQuery, TResult> {
  source: string;
  inner: IDataFetcher<TQuery, TResult>;
  bucket: TokenBucket;
  clock: IClock;
  observers: readonly ICacheObserver[];
}

export class RateLimitProxy<TQuery extends CacheableQuery<TQuery>, TResult>
  implements IDataFetcher<TQuery, TResult>
{
  constructor(private readonly dependencies: RateLimitProxyDependencies<TQuery, TResult>) {}

  fetch(query: TQuery): Promise<TResult> {
    const { source, inner, bucket, clock, observers } = this.dependencies;

    if (!bucket.tryRemoveToken()) {
      const event = { type: 'THROTTLED' as const, source, key: buildCacheKey(source, query), at: clock.now() };
      for (const observer of observers) {
        observer.notify(event);
      }
      return Promise.reject(new RateLimitExceededError(source, bucket.retryAfterMs()));
    }

    return inner.fetch(query);
  }
}
