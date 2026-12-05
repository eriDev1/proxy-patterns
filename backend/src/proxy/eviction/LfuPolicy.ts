import { IEvictionPolicy } from './IEvictionPolicy';

interface Usage {
  count: number;
  insertedAt: number;
}

export class LfuPolicy implements IEvictionPolicy {
  readonly name = 'lfu';
  private readonly usage = new Map<string, Usage>();
  private sequence = 0;

  recordInsert(key: string): void {
    this.usage.set(key, { count: 1, insertedAt: this.sequence++ });
  }

  recordAccess(key: string): void {
    const current = this.usage.get(key);
    if (current) {
      current.count += 1;
    }
  }

  recordRemoval(key: string): void {
    this.usage.delete(key);
  }

  selectVictim(): string | undefined {
    let victim: string | undefined;
    let lowest: Usage | undefined;
    for (const [key, usage] of this.usage) {
      const isLessUsed =
        !lowest ||
        usage.count < lowest.count ||
        (usage.count === lowest.count && usage.insertedAt < lowest.insertedAt);
      if (isLessUsed) {
        victim = key;
        lowest = usage;
      }
    }
    return victim;
  }

  reset(): void {
    this.usage.clear();
  }
}
