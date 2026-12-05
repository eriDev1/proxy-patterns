import { CachedSource, SourceInfo } from './CachedSource';
import { Clock } from './Clock';
import { DataFetcher } from './DataFetcher';
import { FetcherProxy, ProxyContext } from './FetcherProxy';
import { Query } from './cache/cacheKey';
import { EventBus } from './events/EventBus';
import { AccessProxy } from './proxies/AccessProxy';
import { CacheProxy, CacheSettings } from './proxies/CacheProxy';
import { LatencyProxy } from './proxies/LatencyProxy';
import { MetricsProxy } from './proxies/MetricsProxy';
import { RateLimitProxy } from './proxies/RateLimitProxy';

export interface ChainInfrastructure {
  clock: Clock;
  events: EventBus;
}

export class ProxyChain<TQuery extends Query<TQuery>, TResult> {
  private readonly context: ProxyContext;
  private readonly layers: FetcherProxy<TQuery, TResult>[] = [];
  private current: DataFetcher<TQuery, TResult>;

  constructor(
    private readonly info: SourceInfo,
    private readonly origin: DataFetcher<TQuery, TResult>,
    infrastructure: ChainInfrastructure
  ) {
    this.context = { source: info.name, ...infrastructure };
    this.current = origin;
  }

  delay(delayMs: number): this {
    return this.wrap(new LatencyProxy(this.current, this.context, { delayMs }, 'slow origin'));
  }

  metrics(label: 'origin' | 'edge'): this {
    return this.wrap(new MetricsProxy(this.current, this.context, {}, label));
  }

  rateLimit(requestsPerSecond: number, burst: number): this {
    return this.wrap(new RateLimitProxy(this.current, this.context, { requestsPerSecond, burst }, 'protection'));
  }

  cache(settings: Partial<CacheSettings> & Pick<CacheSettings, 'ttlMs'>): this {
    const values = { staleWhileRevalidateMs: 0, maxEntries: 50, evictionPolicy: 'lru', ...settings };
    return this.wrap(new CacheProxy(this.current, this.context, values, 'cache'));
  }

  requireOwner(field: keyof TQuery): this {
    return this.wrap(new AccessProxy(this.current, this.context, field));
  }

  build(): CachedSource<TQuery, TResult> {
    return new CachedSource(this.info, this.current, this.origin, this.layers);
  }

  private wrap(layer: FetcherProxy<TQuery, TResult>): this {
    this.layers.unshift(layer);
    this.current = layer;
    return this;
  }
}
