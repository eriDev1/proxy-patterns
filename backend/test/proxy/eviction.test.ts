import { describe, expect, it } from 'vitest';
import { CacheSettings } from '../../src/proxy/CacheSettings';
import { FifoPolicy } from '../../src/proxy/eviction/FifoPolicy';
import { IEvictionPolicy } from '../../src/proxy/eviction/IEvictionPolicy';
import { LfuPolicy } from '../../src/proxy/eviction/LfuPolicy';
import { LruPolicy } from '../../src/proxy/eviction/LruPolicy';
import { InMemoryCacheStore } from '../../src/proxy/store/InMemoryCacheStore';

function storeWith(policy: IEvictionPolicy) {
  const store = new InMemoryCacheStore<string>(new CacheSettings({ maxEntries: 3 }), policy);
  const put = (key: string) => store.set({ key, value: key, storedAt: 0, expiresAt: 1_000 });
  return { store, put };
}

function fillAndTouch(policy: IEvictionPolicy) {
  const { store, put } = storeWith(policy);
  put('a');
  put('b');
  put('c');
  store.get('a');
  store.get('a');
  store.get('b');
  return { store, evicted: put('d') };
}

describe('eviction policies', () => {
  it('LRU evicts the entry that was used least recently', () => {
    expect(fillAndTouch(new LruPolicy()).evicted).toEqual(['c']);
  });

  it('LFU evicts the entry that was used least often', () => {
    expect(fillAndTouch(new LfuPolicy()).evicted).toEqual(['c']);
  });

  it('LFU breaks ties by evicting the oldest entry', () => {
    const { put } = storeWith(new LfuPolicy());
    put('a');
    put('b');
    put('c');

    expect(put('d')).toEqual(['a']);
  });

  it('FIFO ignores reads and evicts the first inserted entry', () => {
    expect(fillAndTouch(new FifoPolicy()).evicted).toEqual(['a']);
  });

  it('can switch policy at runtime without losing entries', () => {
    const { store, put } = storeWith(new LruPolicy());
    put('a');
    put('b');
    put('c');
    store.useEvictionPolicy(new FifoPolicy());
    store.get('a');

    expect(store.evictionPolicy).toBe('fifo');
    expect(store.list().map((entry) => entry.key)).toEqual(['a', 'b', 'c']);
    expect(put('d')).toEqual(['a']);
  });

  it('forgets usage history when the store is cleared', () => {
    const { store, put } = storeWith(new LruPolicy());
    put('a');
    store.clear();
    put('b');
    put('c');
    put('d');

    expect(put('e')).toEqual(['b']);
  });
});
