import { EvictionPolicyName } from './EvictionPolicy';
import { FifoPolicy } from './FifoPolicy';

export class LruPolicy extends FifoPolicy {
  readonly name: EvictionPolicyName = 'lru';

  recordAccess(key: string): void {
    this.recordInsert(key);
  }
}
