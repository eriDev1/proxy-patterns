import { describe, expect, it } from 'vitest';
import { CatalogEditor } from '../../src/catalog/CatalogEditor';
import { CountingInvalidator, InMemoryBookRepository } from '../fakes';

describe('CatalogEditor', () => {
  it('invalidates the cache after adding a book', async () => {
    const cache = new CountingInvalidator();
    const editor = new CatalogEditor(new InMemoryBookRepository(), cache);

    await editor.add({ title: 'Dune', author: 'Frank Herbert', isbn: '9780441013593' });

    expect(cache.calls).toBe(1);
  });

  it('leaves the cache alone when nothing was removed', async () => {
    const cache = new CountingInvalidator();
    const editor = new CatalogEditor(new InMemoryBookRepository(), cache);

    const removed = await editor.remove('00000000-0000-4000-8000-000000000999');

    expect(removed).toBe(false);
    expect(cache.calls).toBe(0);
  });
});
