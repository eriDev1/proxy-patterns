import { EvictionPolicy, EvictionPolicyName } from './EvictionPolicy';

export class FifoPolicy extends EvictionPolicy {
  readonly name: EvictionPolicyName = 'fifo';
  protected readonly order = new Set<string>();

  recordInsert(key: string): void {
    this.order.delete(key);
    this.order.add(key);
  }

  recordAccess(_key: string): void {}

  recordRemoval(key: string): void {
    this.order.delete(key);
  }

  selectVictim(): string | undefined {
    return this.order.values().next().value;
  }
}
