import { DataFetcher } from './DataFetcher';
import { FetcherProxy, LayerDescription, Settings } from './FetcherProxy';
import { Warmable } from './workers/CacheWarmer';
import { Query } from './cache/cacheKey';
import { CacheEntrySummary, CacheProxy } from './proxies/CacheProxy';

export interface SourceInfo {
  name: string;
  label: string;
  description: string;
}

export interface SourceDescription extends SourceInfo {
  origin: string;
  layers: LayerDescription[];
}

export interface ManagedSource extends Warmable {
  describe(): SourceDescription;
  configure(index: number, patch: Settings): boolean;
  entries(): CacheEntrySummary[];
  invalidate(): void;
  reset(): void;
}

export class CachedSource<TQuery extends Query<TQuery>, TResult> implements ManagedSource {
  constructor(
    readonly info: SourceInfo,
    readonly fetcher: DataFetcher<TQuery, TResult>,
    readonly origin: DataFetcher<TQuery, TResult>,
    readonly layers: readonly FetcherProxy<TQuery, TResult>[]
  ) {}

  get name(): string {
    return this.info.name;
  }

  get innermost(): DataFetcher<TQuery, TResult> {
    return this.layers[this.layers.length - 1] ?? this.origin;
  }

  describe(): SourceDescription {
    return { ...this.info, origin: this.origin.constructor.name, layers: this.layers.map((layer) => layer.describe()) };
  }

  configure(index: number, patch: Settings): boolean {
    const layer = this.layers[index];
    layer?.configure(patch);
    return layer !== undefined;
  }

  entries(): CacheEntrySummary[] {
    return this.cache()?.entries() ?? [];
  }

  invalidate(match?: Partial<TQuery>): void {
    this.cache()?.invalidate(match);
  }

  put(query: TQuery, value: TResult): void {
    this.cache()?.put(query, value);
  }

  refreshExpiring(withinMs: number, minHits: number): number {
    return this.cache()?.refreshExpiring(withinMs, minHits) ?? 0;
  }

  reset(): void {
    for (const layer of this.layers) layer.reset();
  }

  private cache(): CacheProxy<TQuery, TResult> | undefined {
    return this.layers.find((layer): layer is CacheProxy<TQuery, TResult> => layer instanceof CacheProxy);
  }
}
