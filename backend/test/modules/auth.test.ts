import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { AuthGateway } from '../../src/modules/auth/AuthGateway';
import { AuthService } from '../../src/modules/auth/AuthService';
import { authRoutes } from '../../src/modules/auth/auth.routes';
import { authenticateWith, userOf } from '../../src/modules/auth/authenticate';
import { AuthUser, Credentials, Session } from '../../src/modules/auth/types';
import { HttpError } from '../../src/shared/HttpError';

const ana = { email: 'ana@test.dev', password: 'secret1' };

class FakeGateway implements AuthGateway {
  async signIn({ email, password }: Credentials): Promise<Session> {
    if (email !== ana.email || password !== ana.password) throw new HttpError(401, 'wrong');
    return {
      accessToken: 'token-ana',
      refreshToken: 'refresh-ana',
      expiresAt: Date.now() + 3_600_000,
      user: { id: 'ana', email },
    };
  }

  async refresh(refreshToken: string): Promise<Session> {
    if (refreshToken !== 'refresh-ana') throw new HttpError(401, 'ended');
    return this.signIn(ana);
  }

  async signOut(): Promise<void> {}

  async verify(accessToken: string): Promise<AuthUser | undefined> {
    return accessToken === 'token-ana' ? { id: 'ana', email: ana.email } : undefined;
  }
}

async function app() {
  const auth = new AuthService(new FakeGateway());
  const authenticate = authenticateWith(auth);
  const server = Fastify();
  await server.register(cookie);
  await server.register(authRoutes, { prefix: '/auth', service: auth, authenticate, secureCookies: true });
  await server.register(async (api) => {
    api.addHook('preHandler', authenticate);
    api.get('/private', async (request) => userOf(request));
  });
  return server;
}

describe('auth', () => {
  it('signs in with httpOnly cookies that open private routes', async () => {
    const server = await app();
    const login = await server.inject({ method: 'POST', url: '/auth/login', payload: ana });
    const cookies = Object.fromEntries(login.cookies.map((cookie) => [cookie.name, cookie]));
    const withCookie = await server.inject({ url: '/private', cookies: { access_token: 'token-ana' } });
    const withBearer = await server.inject({ url: '/private', headers: { authorization: 'Bearer token-ana' } });
    const anonymous = await server.inject({ url: '/private' });
    const forged = await server.inject({ url: '/private', cookies: { access_token: 'forged' } });

    expect(login.json()).toEqual({ user: { id: 'ana', email: ana.email } });
    expect(cookies.access_token).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });
    expect(cookies.refresh_token).toMatchObject({ httpOnly: true, path: '/auth' });
    expect(cookies.user.httpOnly).toBeUndefined();
    expect([withCookie.statusCode, withBearer.statusCode]).toEqual([200, 200]);
    expect([anonymous.statusCode, forged.statusCode]).toEqual([401, 401]);
  });

  it('refreshes from the refresh cookie and clears cookies on sign out', async () => {
    const server = await app();
    const refreshed = await server.inject({
      method: 'POST',
      url: '/auth/refresh',
      cookies: { refresh_token: 'refresh-ana' },
    });
    const expired = await server.inject({ method: 'POST', url: '/auth/refresh', cookies: { refresh_token: 'old' } });
    const logout = await server.inject({ method: 'POST', url: '/auth/logout', cookies: { access_token: 'token-ana' } });

    expect([refreshed.statusCode, expired.statusCode, logout.statusCode]).toEqual([200, 401, 204]);
    expect(logout.cookies.every((cookie) => cookie.value === '')).toBe(true);
  });

  it('rejects a wrong password and invalid input', async () => {
    const server = await app();
    const wrong = await server.inject({ method: 'POST', url: '/auth/login', payload: { ...ana, password: 'nope123' } });
    const invalid = await server.inject({ method: 'POST', url: '/auth/login', payload: { email: 'x', password: '1' } });
    const noSignUp = await server.inject({ method: 'POST', url: '/auth/register', payload: ana });

    expect([wrong.statusCode, invalid.statusCode, noSignUp.statusCode]).toEqual([401, 400, 404]);
  });
});
