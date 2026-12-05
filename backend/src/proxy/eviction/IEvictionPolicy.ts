export type EvictionPolicyName = 'lru' | 'lfu' | 'fifo';

export const EVICTION_POLICY_NAMES: readonly EvictionPolicyName[] = ['lru', 'lfu', 'fifo'];

export interface IEvictionPolicy {
  readonly name: EvictionPolicyName;
  recordInsert(key: string): void;
  recordAccess(key: string): void;
  recordRemoval(key: string): void;
  selectVictim(): string | undefined;
  reset(): void;
}
