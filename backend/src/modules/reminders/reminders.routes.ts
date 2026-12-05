import { FastifyPluginAsync } from 'fastify';
import { userOf } from '../auth/authenticate';
import { ReminderService } from './ReminderService';
import { NewReminder, REPEATS } from './types';

const createSchema = {
  body: {
    type: 'object',
    required: ['message', 'remindAt'],
    additionalProperties: false,
    properties: {
      workId: { type: 'string', pattern: '^OL[0-9]+W$' },
      message: { type: 'string', minLength: 1, maxLength: 200 },
      remindAt: { type: 'string', format: 'date-time' },
      repeat: { type: 'string', enum: REPEATS, default: 'none' },
    },
  },
} as const;

const idParams = { params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } } } as const;

export const reminderRoutes: FastifyPluginAsync<{ service: ReminderService }> = async (app, { service }) => {
  app.get('/', (request) => service.list(userOf(request).id));

  app.post<{ Body: NewReminder }>('/', { schema: createSchema }, async (request, reply) =>
    reply.code(201).send(await service.create(userOf(request).id, request.body))
  );

  app.delete<{ Params: { id: string } }>('/:id', { schema: idParams }, async (request, reply) => {
    await service.remove(userOf(request).id, request.params.id);
    return reply.code(204).send();
  });
};
