import { ManagedSource } from './Source';

export class SourceRegistry {
  private readonly sources = new Map<string, ManagedSource>();

  register(source: ManagedSource): void {
    this.sources.set(source.name, source);
  }

  get(name: string): ManagedSource | undefined {
    return this.sources.get(name);
  }

  all(): ManagedSource[] {
    return [...this.sources.values()];
  }
}
