import { IEvictionPolicy } from './IEvictionPolicy';

export class LruPolicy implements IEvictionPolicy {
  readonly name = 'lru';
  private readonly order = new Set<string>();

  recordInsert(key: string): void {
    this.touch(key);
  }

  recordAccess(key: string): void {
    this.touch(key);
  }

  recordRemoval(key: string): void {
    this.order.delete(key);
  }

  selectVictim(): string | undefined {
    return this.order.values().next().value;
  }

  reset(): void {
    this.order.clear();
  }

  private touch(key: string): void {
    this.order.delete(key);
    this.order.add(key);
  }
}
