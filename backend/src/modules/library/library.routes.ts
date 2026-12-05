import { FastifyPluginAsync } from 'fastify';
import { userOf } from '../auth/authenticate';
import { LibraryService } from './LibraryService';
import { BookChanges, LibraryQuery, READING_STATUSES } from './types';

const idParams = { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } } as const;

const listSchema = {
  querystring: { type: 'object', properties: { status: { type: 'string', enum: READING_STATUSES } } },
} as const;

const addSchema = {
  body: {
    type: 'object',
    required: ['workId'],
    additionalProperties: false,
    properties: { workId: { type: 'string', pattern: '^OL[0-9]+W$' } },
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
  app.get<{ Querystring: Pick<LibraryQuery, 'status'> }>('/', { schema: listSchema }, (request) =>
    service.list(userOf(request).id, request.query)
  );

  app.post<{ Body: { workId: string } }>('/', { schema: addSchema }, async (request, reply) =>
    reply.code(201).send(await service.add(userOf(request).id, request.body.workId))
  );

  app.patch<{ Params: { id: string }; Body: BookChanges }>('/:id', { schema: updateSchema }, (request) =>
    service.update(userOf(request).id, request.params.id, request.body)
  );

  app.delete<{ Params: { id: string } }>('/:id', { schema: { params: idParams } }, async (request, reply) => {
    await service.remove(userOf(request).id, request.params.id);
    return reply.code(204).send();
  });
};
