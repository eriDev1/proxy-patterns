import { SimulatedLatency } from '../catalog/SimulatedLatency';
import { CacheProxy } from '../proxy/CacheProxy';
import { CacheSettings, CacheSettingsValues } from '../proxy/CacheSettings';
import { IDataFetcher } from '../proxy/IDataFetcher';
import { MetricsProxy } from '../proxy/MetricsProxy';
import { RateLimitProxy } from '../proxy/RateLimitProxy';
import { CacheableQuery } from '../proxy/cacheKey';
import { createEvictionPolicy } from '../proxy/eviction/createEvictionPolicy';
import { ICacheObserver } from '../proxy/events/ICacheObserver';
import { LatencyRecorder } from '../proxy/metrics/LatencyRecorder';
import { RateLimitSettings, RateLimitSettingsValues } from '../proxy/rate-limit/RateLimitSettings';
import { TokenBucket } from '../proxy/rate-limit/TokenBucket';
import { InMemoryCacheStore } from '../proxy/store/InMemoryCacheStore';
import { IClock } from '../shared/IClock';
import { Source } from './Source';

export interface SourceDefinition<TQuery, TResult> {
  name: string;
  label: string;
  description: string;
  realFetcher: IDataFetcher<TQuery, TResult>;
  cache: Partial<CacheSettingsValues>;
  rateLimit: RateLimitSettingsValues;
  latency?: SimulatedLatency;
}

export interface SourceInfrastructure {
  clock: IClock;
  observers: readonly ICacheObserver[];
}

export const CHAIN_LAYERS = ['MetricsProxy (edge)', 'CacheProxy', 'RateLimitProxy', 'MetricsProxy (origin)'];

export function createSource<TQuery extends CacheableQuery<TQuery>, TResult>(
  definition: SourceDefinition<TQuery, TResult>,
  { clock, observers }: SourceInfrastructure
): Source<TQuery, TResult> {
  const cacheSettings = new CacheSettings(definition.cache);
  const rateLimit = new RateLimitSettings(definition.rateLimit);
  const bucket = new TokenBucket(rateLimit, clock);
  const edgeMetrics = new LatencyRecorder();
  const originMetrics = new LatencyRecorder();

  const origin = new MetricsProxy(definition.realFetcher, originMetrics, clock);
  const limited = new RateLimitProxy({ source: definition.name, inner: origin, bucket, clock, observers });
  const cache = new CacheProxy<TQuery, TResult>({
    namespace: definition.name,
    realFetcher: limited,
    store: new InMemoryCacheStore<TResult>(cacheSettings, createEvictionPolicy('lru')),
    settings: cacheSettings,
    clock,
    observers,
  });
  const edge = new MetricsProxy(cache, edgeMetrics, clock);

  return {
    name: definition.name,
    label: definition.label,
    description: definition.description,
    layers: [...CHAIN_LAYERS, definition.realFetcher.constructor.name],
    fetcher: edge,
    realFetcher: definition.realFetcher,
    cache,
    cacheSettings,
    rateLimit,
    bucket,
    edgeMetrics,
    originMetrics,
    latency: definition.latency,
  };
}
