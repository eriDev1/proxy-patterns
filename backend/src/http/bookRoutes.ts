import { FastifyInstance } from 'fastify';
import { NewBook } from '../catalog/Book';
import { BookPage, BookQuery } from '../catalog/BookQuery';
import { CatalogEditor } from '../catalog/CatalogEditor';
import { IDataFetcher } from '../proxy/IDataFetcher';

export interface BookRouteDependencies {
  catalog: IDataFetcher<BookQuery, BookPage>;
  editor: CatalogEditor;
}

const listQuerySchema = {
  type: 'object',
  properties: {
    search: { type: 'string', maxLength: 100 },
    page: { type: 'integer', minimum: 1, default: 1 },
    pageSize: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
  },
} as const;

const newBookSchema = {
  type: 'object',
  required: ['title', 'author', 'isbn'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 200 },
    author: { type: 'string', minLength: 1, maxLength: 200 },
    isbn: { type: 'string', minLength: 1, maxLength: 20 },
  },
} as const;

const idParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
} as const;

function normalizeQuery(query: BookQuery): BookQuery {
  const search = query.search?.trim();
  return { ...query, search: search ? search : undefined };
}

export function registerBookRoutes(app: FastifyInstance, { catalog, editor }: BookRouteDependencies) {
  app.get<{ Querystring: BookQuery }>(
    '/books',
    { schema: { querystring: listQuerySchema } },
    (request) => catalog.fetch(normalizeQuery(request.query))
  );

  app.post<{ Body: NewBook }>(
    '/books',
    { schema: { body: newBookSchema } },
    async (request, reply) => {
      const book = await editor.add(request.body);
      return reply.code(201).send(book);
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/books/:id',
    { schema: { params: idParamsSchema } },
    async (request, reply) => {
      const removed = await editor.remove(request.params.id);
      if (!removed) {
        return reply.code(404).send({ error: 'Book not found' });
      }
      return reply.code(204).send();
    }
  );
}
