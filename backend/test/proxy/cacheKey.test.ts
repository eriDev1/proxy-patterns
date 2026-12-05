import { describe, expect, it } from 'vitest';
import { buildCacheKey } from '../../src/proxy/cacheKey';

interface Filter {
  page: number;
  pageSize: number;
  search?: string;
  availableOnly?: boolean;
}

describe('buildCacheKey', () => {
  it('builds the same key regardless of property order', () => {
    const first = buildCacheKey<Filter>('books', { page: 1, pageSize: 10, search: 'dune' });
    const second = buildCacheKey<Filter>('books', { search: 'dune', pageSize: 10, page: 1 });

    expect(first).toBe(second);
    expect(first).toBe('books:page=1&pageSize=10&search=dune');
  });

  it('ignores empty and undefined values', () => {
    const key = buildCacheKey<Filter>('books', {
      page: 2,
      pageSize: 10,
      search: '',
      availableOnly: undefined,
    });

    expect(key).toBe('books:page=2&pageSize=10');
  });
});
