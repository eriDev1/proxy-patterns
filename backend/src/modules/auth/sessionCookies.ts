import { FastifyReply, FastifyRequest } from 'fastify';
import { Session } from './types';

const ACCESS = 'access_token';
const REFRESH = 'refresh_token';
const USER = 'user';
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;
const BEARER = /^Bearer (.+)$/;

const base = (secure: boolean) => ({ path: '/', sameSite: 'lax' as const, secure });

export function accessTokenOf(request: FastifyRequest): string | undefined {
  return BEARER.exec(request.headers.authorization ?? '')?.[1] ?? request.cookies[ACCESS];
}

export function refreshTokenOf(request: FastifyRequest): string | undefined {
  return request.cookies[REFRESH];
}

export function writeSession(reply: FastifyReply, session: Session, secure: boolean): void {
  const accessSeconds = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000));
  reply
    .setCookie(ACCESS, session.accessToken, { ...base(secure), httpOnly: true, maxAge: accessSeconds })
    .setCookie(REFRESH, session.refreshToken, {
      ...base(secure),
      path: '/auth',
      httpOnly: true,
      maxAge: THIRTY_DAYS_SECONDS,
    })
    .setCookie(USER, session.user.email, { ...base(secure), maxAge: THIRTY_DAYS_SECONDS });
}

export function clearSession(reply: FastifyReply, secure: boolean): void {
  reply
    .clearCookie(ACCESS, base(secure))
    .clearCookie(REFRESH, { ...base(secure), path: '/auth' })
    .clearCookie(USER, base(secure));
}
