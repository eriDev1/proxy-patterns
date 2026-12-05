import { FastifyPluginAsync } from 'fastify';
import { DataFetcher } from '../../kit/DataFetcher';
import { Book, BookQuery, CatalogPage, CatalogQuery } from './types';

export interface CatalogRouteOptions {
  search: DataFetcher<CatalogQuery, CatalogPage>;
  books: DataFetcher<BookQuery, Book>;
}

const searchSchema = {
  querystring: {
    type: 'object',
    properties: {
      q: { type: 'string', maxLength: 100, default: '' },
      page: { type: 'integer', minimum: 1, maximum: 100, default: 1 },
      free: { type: 'boolean', default: false },
    },
  },
} as const;

const bookSchema = {
  params: { type: 'object', properties: { workId: { type: 'string', pattern: '^OL[0-9]+W$' } } },
} as const;

export const catalogRoutes: FastifyPluginAsync<CatalogRouteOptions> = async (app, { search, books }) => {
  app.get<{ Querystring: { q: string; page: number; free: boolean } }>('/search', { schema: searchSchema }, (request) =>
    search.fetch({
      search: request.query.q.trim().toLowerCase(),
      page: request.query.page,
      free: request.query.free || undefined,
    })
  );
  app.get<{ Params: BookQuery }>('/books/:workId', { schema: bookSchema }, (request) =>
    books.fetch({ workId: request.params.workId })
  );
};
