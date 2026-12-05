import { FastifyInstance } from 'fastify';
import { WorkDetails, WorkQuery } from '../openlibrary/OpenLibraryWork';
import { IDataFetcher } from '../proxy/IDataFetcher';

const paramsSchema = {
  type: 'object',
  required: ['workId'],
  properties: { workId: { type: 'string', pattern: '^OL[0-9]+W$' } },
} as const;

export function registerWorkRoutes(app: FastifyInstance, works: IDataFetcher<WorkQuery, WorkDetails>) {
  app.get<{ Params: WorkQuery }>(
    '/works/:workId',
    { schema: { params: paramsSchema } },
    (request) => works.fetch({ workId: request.params.workId })
  );
}
