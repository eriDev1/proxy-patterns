import { EvictionPolicy } from './EvictionPolicy';
import { FifoPolicy } from './FifoPolicy';
import { LfuPolicy } from './LfuPolicy';
import { LruPolicy } from './LruPolicy';

const POLICIES: Record<string, () => EvictionPolicy> = {
  lru: () => new LruPolicy(),
  lfu: () => new LfuPolicy(),
  fifo: () => new FifoPolicy(),
};

export function createEvictionPolicy(name: string): EvictionPolicy {
  return (POLICIES[name] ?? POLICIES.lru)();
}
