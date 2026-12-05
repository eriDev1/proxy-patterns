import { EvictionPolicy, EvictionPolicyName } from './EvictionPolicy';

export class LfuPolicy extends EvictionPolicy {
  readonly name: EvictionPolicyName = 'lfu';
  private readonly uses = new Map<string, number>();

  recordInsert(key: string): void {
    this.uses.delete(key);
    this.uses.set(key, 1);
  }

  recordAccess(key: string): void {
    const uses = this.uses.get(key);
    if (uses !== undefined) this.uses.set(key, uses + 1);
  }

  recordRemoval(key: string): void {
    this.uses.delete(key);
  }

  selectVictim(): string | undefined {
    let victim: string | undefined;
    let fewest = Infinity;
    for (const [key, uses] of this.uses) {
      if (uses < fewest) {
        victim = key;
        fewest = uses;
      }
    }
    return victim;
  }
}
