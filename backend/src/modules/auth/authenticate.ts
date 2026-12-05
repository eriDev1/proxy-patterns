import { FastifyRequest, preHandlerAsyncHookHandler } from 'fastify';
import { HttpError } from '../../shared/HttpError';
import { AuthService } from './AuthService';
import { accessTokenOf } from './sessionCookies';
import { AuthUser } from './types';

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

export type Authenticate = preHandlerAsyncHookHandler;

export function authenticateWith(auth: AuthService): Authenticate {
  return async (request) => {
    request.user = await auth.authenticate(accessTokenOf(request));
  };
}

export function userOf(request: FastifyRequest): AuthUser {
  if (!request.user) throw new HttpError(401, 'Sign in to continue');
  return request.user;
}
