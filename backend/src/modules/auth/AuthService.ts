import { HttpError } from '../../shared/HttpError';
import { AuthGateway } from './AuthGateway';
import { AuthUser, Credentials, Session } from './types';

export class AuthService {
  constructor(private readonly gateway: AuthGateway) {}

  login(credentials: Credentials): Promise<Session> {
    return this.gateway.signIn(credentials);
  }

  refresh(refreshToken?: string): Promise<Session> {
    if (!refreshToken) throw new HttpError(401, 'Sign in to continue');
    return this.gateway.refresh(refreshToken);
  }

  async logout(accessToken?: string): Promise<void> {
    if (accessToken) await this.gateway.signOut(accessToken);
  }

  async authenticate(accessToken?: string): Promise<AuthUser> {
    const user = accessToken ? await this.gateway.verify(accessToken) : undefined;
    if (!user) throw new HttpError(401, 'Sign in to continue');
    return user;
  }
}
