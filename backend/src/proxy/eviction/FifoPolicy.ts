import { IEvictionPolicy } from './IEvictionPolicy';

export class FifoPolicy implements IEvictionPolicy {
  readonly name = 'fifo';
  private readonly order = new Set<string>();

  recordInsert(key: string): void {
    this.order.delete(key);
    this.order.add(key);
  }

  recordAccess(): void {}

  recordRemoval(key: string): void {
    this.order.delete(key);
  }

  selectVictim(): string | undefined {
    return this.order.values().next().value;
  }

  reset(): void {
    this.order.clear();
  }
}
