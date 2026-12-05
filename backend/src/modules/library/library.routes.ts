import { FastifyPluginAsync } from 'fastify';
import { LibraryService } from './LibraryService';
import { BookChanges, LibraryQuery, NewLibraryBook, READING_STATUSES } from './types';

const idParams = { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } } as const;

const listSchema = {
  querystring: {
    type: 'object',
    properties: { status: { type: 'string', enum: READING_STATUSES }, search: { type: 'string', maxLength: 100 } },
  },
} as const;

const addSchema = {
  body: {
    type: 'object',
    required: ['workId', 'title'],
    additionalProperties: false,
    properties: {
      workId: { type: 'string', pattern: '^OL[0-9]+W$' },
      title: { type: 'string', minLength: 1, maxLength: 300 },
      authors: { type: 'array', items: { type: 'string', maxLength: 200 }, maxItems: 10, default: [] },
      coverUrl: { type: 'string', maxLength: 300 },
      firstPublishYear: { type: 'integer' },
    },
  },
} as const;

const updateSchema = {
  params: idParams,
  body: {
    type: 'object',
    minProperties: 1,
    additionalProperties: false,
    properties: {
      status: { type: 'string', enum: READING_STATUSES },
      rating: { type: ['integer', 'null'], minimum: 1, maximum: 5 },
    },
  },
} as const;

export const libraryRoutes: FastifyPluginAsync<{ service: LibraryService }> = async (app, { service }) => {
  app.get<{ Querystring: LibraryQuery }>('/', { schema: listSchema }, (request) => service.list(request.query));

  app.post<{ Body: NewLibraryBook }>('/', { schema: addSchema }, async (request, reply) =>
    reply.code(201).send(await service.add(request.body))
  );

  app.patch<{ Params: { id: string }; Body: BookChanges }>('/:id', { schema: updateSchema }, (request) =>
    service.update(request.params.id, request.body)
  );

  app.delete<{ Params: { id: string } }>('/:id', { schema: { params: idParams } }, async (request, reply) => {
    await service.remove(request.params.id);
    return reply.code(204).send();
  });

  app.post('/sync', () => service.sync());
};
