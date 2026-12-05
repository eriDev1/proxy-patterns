import { EvictionPolicyName, IEvictionPolicy } from './IEvictionPolicy';
import { FifoPolicy } from './FifoPolicy';
import { LfuPolicy } from './LfuPolicy';
import { LruPolicy } from './LruPolicy';

export function createEvictionPolicy(name: EvictionPolicyName): IEvictionPolicy {
  switch (name) {
    case 'lfu':
      return new LfuPolicy();
    case 'fifo':
      return new FifoPolicy();
    case 'lru':
      return new LruPolicy();
  }
}
