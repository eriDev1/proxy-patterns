import { AccessDeniedError } from '../AccessDeniedError';
import { FetcherProxy, ProxyContext } from '../FetcherProxy';
import { DataFetcher } from '../DataFetcher';
import { Query } from '../cache/cacheKey';

export class AccessProxy<TQuery extends Query<TQuery>, TResult> extends FetcherProxy<TQuery, TResult> {
  protected readonly definitions = [];

  constructor(
    inner: DataFetcher<TQuery, TResult>,
    context: ProxyContext,
    private readonly ownerField: keyof TQuery
  ) {
    super(inner, context, {}, `owner: ${String(ownerField)}`);
  }

  fetch(query: TQuery): Promise<TResult> {
    if (!query[this.ownerField]) {
      this.emit('DENIED', this.keyOf(query));
      return Promise.reject(new AccessDeniedError(this.context.source));
    }
    return this.inner.fetch(query);
  }

  protected stats(): Record<string, number> {
    return { denied: this.count('DENIED') };
  }
}
