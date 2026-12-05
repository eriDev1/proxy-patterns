import { FastifyPluginAsync } from 'fastify';
import { AuthService } from './AuthService';
import { Authenticate, userOf } from './authenticate';
import { accessTokenOf, clearSession, refreshTokenOf, writeSession } from './sessionCookies';
import { Credentials } from './types';

export interface AuthRouteOptions {
  service: AuthService;
  authenticate: Authenticate;
  secureCookies: boolean;
}

const credentialsSchema = {
  body: {
    type: 'object',
    required: ['email', 'password'],
    additionalProperties: false,
    properties: {
      email: { type: 'string', format: 'email', maxLength: 254 },
      password: { type: 'string', minLength: 6, maxLength: 72 },
    },
  },
} as const;

export const authRoutes: FastifyPluginAsync<AuthRouteOptions> = async (
  app,
  { service, authenticate, secureCookies }
) => {
  app.post<{ Body: Credentials }>('/login', { schema: credentialsSchema }, async (request, reply) => {
    const session = await service.login(request.body);
    writeSession(reply, session, secureCookies);
    return { user: session.user };
  });

  app.post('/refresh', async (request, reply) => {
    try {
      const session = await service.refresh(refreshTokenOf(request));
      writeSession(reply, session, secureCookies);
      return { user: session.user };
    } catch (error) {
      clearSession(reply, secureCookies);
      throw error;
    }
  });

  app.post('/logout', async (request, reply) => {
    await service.logout(accessTokenOf(request));
    clearSession(reply, secureCookies);
    return reply.code(204).send();
  });

  app.get('/me', { preHandler: authenticate }, async (request) => userOf(request));
};
