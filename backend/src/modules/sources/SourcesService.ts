import { ManagedSource, SourceDescription } from '../../kit/CachedSource';
import { WarmerStatus } from '../../kit/workers/CacheWarmer';
import { Settings } from '../../kit/FetcherProxy';
import { CacheEntrySummary } from '../../kit/proxies/CacheProxy';
import { HttpError } from '../../shared/HttpError';
import { SettingsChange } from '../history/types';

export class SourcesService {
  private readonly sources: Map<string, ManagedSource>;

  constructor(
    sources: readonly ManagedSource[],
    private readonly recordChanges: (changes: SettingsChange[]) => Promise<void>,
    private readonly warmer: { status(): WarmerStatus }
  ) {
    this.sources = new Map(sources.map((source) => [source.name, source]));
  }

  warmerStatus(): WarmerStatus {
    return this.warmer.status();
  }

  list(): SourceDescription[] {
    return [...this.sources.values()].map((source) => source.describe());
  }

  describe(name: string): SourceDescription {
    return this.find(name).describe();
  }

  async configure(name: string, index: number, patch: Settings): Promise<SourceDescription> {
    const source = this.find(name);
    const before = source.describe().layers[index];
    if (!source.configure(index, patch)) throw new HttpError(404, `Layer ${index} not found`);
    const after = source.describe().layers[index];
    const changes = after.settings.flatMap((setting, position) => {
      const oldValue = before.settings[position].value;
      return oldValue === setting.value
        ? []
        : [{ source: name, field: setting.key, oldValue: String(oldValue), newValue: String(setting.value) }];
    });
    if (changes.length > 0) await this.recordChanges(changes);
    return source.describe();
  }

  entries(name: string): CacheEntrySummary[] {
    return this.find(name).entries();
  }

  clearCache(name: string): void {
    this.find(name).invalidate();
  }

  resetStats(name: string): void {
    this.find(name).reset();
  }

  private find(name: string): ManagedSource {
    const source = this.sources.get(name);
    if (!source) throw new HttpError(404, `Source ${name} not found`);
    return source;
  }
}
