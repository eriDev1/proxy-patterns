import { IClock } from '../domain/interfaces/IClock';
import { IDataFetcher } from '../domain/interfaces/IDataFetcher';
import { CacheProxy } from './CacheProxy';
import { CacheRegistry } from './CacheRegistry';
import { CacheSettings } from './CacheSettings';
import { InMemoryCacheStore } from './InMemoryCacheStore';
import { CacheableQuery, QueryKeyStrategy } from './QueryKeyStrategy';
import { ICacheObserver } from './events/ICacheObserver';

export interface CacheInfrastructure {
  settings: CacheSettings;
  clock: IClock;
  observer: ICacheObserver;
  registry: CacheRegistry;
}

export function createCacheProxy<TQuery extends CacheableQuery<TQuery>, TResult>(
  source: string,
  realFetcher: IDataFetcher<TQuery, TResult>,
  infrastructure: CacheInfrastructure
): CacheProxy<TQuery, TResult> {
  const proxy = new CacheProxy<TQuery, TResult>({
    source,
    realFetcher,
    store: new InMemoryCacheStore<TResult>(infrastructure.settings),
    keyStrategy: new QueryKeyStrategy<TQuery>(source),
    settings: infrastructure.settings,
    clock: infrastructure.clock,
    observer: infrastructure.observer,
  });
  infrastructure.registry.register(proxy);
  return proxy;
}
