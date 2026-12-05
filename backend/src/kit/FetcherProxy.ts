import { Clock } from './Clock';
import { DataFetcher } from './DataFetcher';
import { Query, buildCacheKey } from './cache/cacheKey';
import { CacheEventType } from './events/CacheEvent';
import { EventBus } from './events/EventBus';

export interface ProxyContext {
  source: string;
  clock: Clock;
  events: EventBus;
}

export type SettingValue = number | string;
export type Settings = Record<string, SettingValue>;

export interface SettingDefinition {
  key: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: readonly string[];
}

export interface LayerDescription {
  kind: string;
  label: string;
  stats: Record<string, number>;
  settings: (SettingDefinition & { value: SettingValue })[];
}

export abstract class FetcherProxy<
  TQuery extends Query<TQuery>,
  TResult,
  TSettings extends Settings = Settings,
> implements DataFetcher<TQuery, TResult> {
  protected abstract readonly definitions: readonly SettingDefinition[];
  private counts = new Map<CacheEventType, number>();

  constructor(
    protected readonly inner: DataFetcher<TQuery, TResult>,
    protected readonly context: ProxyContext,
    protected readonly settings: TSettings,
    readonly label: string
  ) {}

  abstract fetch(query: TQuery): Promise<TResult>;

  protected abstract stats(): Record<string, number>;

  protected applySettings(): void {}

  describe(): LayerDescription {
    return {
      kind: this.constructor.name,
      label: this.label,
      stats: this.stats(),
      settings: this.definitions.map((definition) => ({ ...definition, value: this.settings[definition.key] })),
    };
  }

  configure(patch: Settings): void {
    for (const definition of this.definitions) {
      const value = patch[definition.key];
      if (value !== undefined) {
        (this.settings as Settings)[definition.key] = this.normalize(definition, value);
      }
    }
    this.applySettings();
  }

  reset(): void {
    this.counts = new Map();
  }

  protected count(type: CacheEventType): number {
    return this.counts.get(type) ?? 0;
  }

  protected keyOf(query: TQuery): string {
    return buildCacheKey(this.context.source, query);
  }

  protected emit(type: CacheEventType, key: string, durationMs?: number): void {
    this.counts.set(type, this.count(type) + 1);
    this.context.events.publish({ type, source: this.context.source, key, at: this.context.clock.now(), durationMs });
  }

  private normalize(definition: SettingDefinition, value: SettingValue): SettingValue {
    const current = this.settings[definition.key];
    if (definition.options) {
      return definition.options.includes(String(value)) ? String(value) : current;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) return current;
    return Math.min(definition.max ?? Infinity, Math.max(definition.min ?? 0, Math.round(number)));
  }
}
