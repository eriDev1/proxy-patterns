import { describe, expect, it } from 'vitest';
import { QueryKeyStrategy } from '../src/cache/QueryKeyStrategy';

interface Filter {
  page: number;
  pageSize: number;
  search?: string;
  availableOnly?: boolean;
}

describe('QueryKeyStrategy', () => {
  const strategy = new QueryKeyStrategy<Filter>('books');

  it('builds the same key regardless of property order', () => {
    const first = strategy.keyFor({ page: 1, pageSize: 10, search: 'dune' });
    const second = strategy.keyFor({ search: 'dune', pageSize: 10, page: 1 });

    expect(first).toBe(second);
    expect(first).toBe('books:page=1&pageSize=10&search=dune');
  });

  it('ignores empty and undefined values', () => {
    expect(strategy.keyFor({ page: 2, pageSize: 10, search: '', availableOnly: undefined })).toBe(
      'books:page=2&pageSize=10'
    );
  });
});
