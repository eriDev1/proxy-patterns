import { FastifyPluginAsync } from 'fastify';
import { userOf } from '../auth/authenticate';
import { BookmarkService } from './BookmarkService';
import { NewBookmark } from './types';

const workId = { type: 'string', pattern: '^OL[0-9]+W$' } as const;

const listSchema = { querystring: { type: 'object', properties: { workId } } } as const;

const addSchema = {
  body: {
    type: 'object',
    required: ['workId', 'page'],
    additionalProperties: false,
    properties: {
      workId,
      page: { type: 'integer', minimum: 1 },
      note: { type: 'string', maxLength: 500, default: '' },
    },
  },
} as const;

const idParams = { params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } } } as const;

export const bookmarkRoutes: FastifyPluginAsync<{ service: BookmarkService }> = async (app, { service }) => {
  app.get<{ Querystring: { workId?: string } }>('/', { schema: listSchema }, (request) =>
    service.list(userOf(request).id, request.query.workId)
  );

  app.post<{ Body: NewBookmark }>('/', { schema: addSchema }, async (request, reply) =>
    reply.code(201).send(await service.add(userOf(request).id, request.body))
  );

  app.delete<{ Params: { id: string } }>('/:id', { schema: idParams }, async (request, reply) => {
    await service.remove(userOf(request).id, request.params.id);
    return reply.code(204).send();
  });
};
