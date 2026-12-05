export const EVICTION_POLICIES = ['lru', 'lfu', 'fifo'] as const;

export type EvictionPolicyName = (typeof EVICTION_POLICIES)[number];

export abstract class EvictionPolicy {
  abstract readonly name: EvictionPolicyName;
  abstract recordInsert(key: string): void;
  abstract recordAccess(key: string): void;
  abstract recordRemoval(key: string): void;
  abstract selectVictim(): string | undefined;
}
