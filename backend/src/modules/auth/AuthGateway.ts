import { AuthUser, Credentials, Session } from './types';

export interface AuthGateway {
  signIn(credentials: Credentials): Promise<Session>;
  refresh(refreshToken: string): Promise<Session>;
  signOut(accessToken: string): Promise<void>;
  verify(accessToken: string): Promise<AuthUser | undefined>;
}
