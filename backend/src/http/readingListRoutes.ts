import { FastifyInstance } from 'fastify';
import { IReadingListRepository } from '../readinglist/IReadingListRepository';
import { NewReadingListEntry, READING_STATUSES, ReadingListChanges } from '../readinglist/ReadingListEntry';

const newEntrySchema = {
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
} as const;

const changesSchema = {
  type: 'object',
  additionalProperties: false,
  minProperties: 1,
  properties: {
    status: { type: 'string', enum: READING_STATUSES },
    rating: { type: ['integer', 'null'], minimum: 1, maximum: 5 },
  },
} as const;

const idParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
} as const;

export function registerReadingListRoutes(app: FastifyInstance, repository: IReadingListRepository) {
  app.get('/reading-list', async () => repository.list());

  app.post<{ Body: NewReadingListEntry }>(
    '/reading-list',
    { schema: { body: newEntrySchema } },
    async (request, reply) => reply.code(201).send(await repository.add(request.body))
  );

  app.patch<{ Params: { id: string }; Body: ReadingListChanges }>(
    '/reading-list/:id',
    { schema: { params: idParamsSchema, body: changesSchema } },
    async (request, reply) => {
      const entry = await repository.update(request.params.id, request.body);
      return entry ?? reply.code(404).send({ error: 'Entry not found' });
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/reading-list/:id',
    { schema: { params: idParamsSchema } },
    async (request, reply) => {
      const removed = await repository.remove(request.params.id);
      return removed ? reply.code(204).send() : reply.code(404).send({ error: 'Entry not found' });
    }
  );
}
