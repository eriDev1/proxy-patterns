import { SimulatedLatency } from '../catalog/SimulatedLatency';
import { CacheSettings } from '../proxy/CacheSettings';
import { IDataFetcher } from '../proxy/IDataFetcher';
import { IManagedCache } from '../proxy/IManagedCache';
import { LatencyRecorder } from '../proxy/metrics/LatencyRecorder';
import { RateLimitSettings } from '../proxy/rate-limit/RateLimitSettings';
import { TokenBucket } from '../proxy/rate-limit/TokenBucket';

export interface ManagedSource {
  readonly name: string;
  readonly label: string;
  readonly description: string;
  readonly layers: readonly string[];
  readonly cache: IManagedCache;
  readonly cacheSettings: CacheSettings;
  readonly rateLimit: RateLimitSettings;
  readonly bucket: TokenBucket;
  readonly edgeMetrics: LatencyRecorder;
  readonly originMetrics: LatencyRecorder;
  readonly latency?: SimulatedLatency;
}

export interface Source<TQuery, TResult> extends ManagedSource {
  readonly fetcher: IDataFetcher<TQuery, TResult>;
  readonly realFetcher: IDataFetcher<TQuery, TResult>;
}
