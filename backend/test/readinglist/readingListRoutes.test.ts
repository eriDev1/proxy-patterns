import Fastify, { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { registerReadingListRoutes } from '../../src/http/readingListRoutes';
import { AlreadyInListError } from '../../src/readinglist/AlreadyInListError';
import { IReadingListRepository } from '../../src/readinglist/IReadingListRepository';
import { NewReadingListEntry, ReadingListChanges, ReadingListEntry } from '../../src/readinglist/ReadingListEntry';

class InMemoryReadingList implements IReadingListRepository {
  entries: ReadingListEntry[] = [];

  async list() {
    return this.entries;
  }

  async add(entry: NewReadingListEntry) {
    if (this.entries.some((existing) => existing.workId === entry.workId)) throw new AlreadyInListError(entry.workId);
    const created: ReadingListEntry = {
      ...entry,
      id: `00000000-0000-4000-8000-00000000000${this.entries.length}`,
      status: 'to_read',
      addedAt: '2026-12-05T00:00:00.000Z',
      updatedAt: '2026-12-05T00:00:00.000Z',
    };
    this.entries.push(created);
    return created;
  }

  async update(id: string, changes: ReadingListChanges) {
    const entry = this.entries.find((existing) => existing.id === id);
    if (!entry) return undefined;
    Object.assign(entry, { ...changes, rating: changes.rating ?? undefined });
    return entry;
  }

  async remove(id: string) {
    const before = this.entries.length;
    this.entries = this.entries.filter((entry) => entry.id !== id);
    return this.entries.length < before;
  }
}

describe('reading list routes', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = Fastify();
    registerReadingListRoutes(app, new InMemoryReadingList());
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  const hobbit = { workId: 'OL27482W', title: 'The Hobbit', authors: ['J.R.R. Tolkien'] };

  it('adds a book once and rejects the duplicate with 409', async () => {
    const first = await app.inject({ method: 'POST', url: '/reading-list', payload: hobbit });
    const second = await app.inject({ method: 'POST', url: '/reading-list', payload: hobbit });

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(409);
  });

  it('rejects an invalid work id', async () => {
    const response = await app.inject({ method: 'POST', url: '/reading-list', payload: { ...hobbit, workId: 'abc' } });

    expect(response.statusCode).toBe(400);
  });

  it('updates the status and rating, then removes the entry', async () => {
    const { id } = (await app.inject({ method: 'POST', url: '/reading-list', payload: hobbit })).json();
    const updated = await app.inject({ method: 'PATCH', url: `/reading-list/${id}`, payload: { status: 'done', rating: 5 } });
    const removed = await app.inject({ method: 'DELETE', url: `/reading-list/${id}` });

    expect(updated.json()).toMatchObject({ status: 'done', rating: 5 });
    expect(removed.statusCode).toBe(204);
  });

  it('rejects a rating outside 1 to 5', async () => {
    const { id } = (await app.inject({ method: 'POST', url: '/reading-list', payload: hobbit })).json();
    const response = await app.inject({ method: 'PATCH', url: `/reading-list/${id}`, payload: { rating: 9 } });

    expect(response.statusCode).toBe(400);
  });
});
