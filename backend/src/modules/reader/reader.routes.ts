import { FastifyPluginAsync } from 'fastify';
import { userOf } from '../auth/authenticate';
import { ReaderService } from './ReaderService';

const pageSchema = {
  params: {
    type: 'object',
    properties: {
      workId: { type: 'string', pattern: '^OL[0-9]+W$' },
      page: { type: 'integer', minimum: 1, maximum: 100_000 },
    },
  },
} as const;

export const readerRoutes: FastifyPluginAsync<{ service: ReaderService }> = async (app, { service }) => {
  app.get<{ Params: { workId: string; page: number } }>('/:workId/pages/:page', { schema: pageSchema }, (request) =>
    service.page(userOf(request).id, request.params.workId, request.params.page)
  );
};
