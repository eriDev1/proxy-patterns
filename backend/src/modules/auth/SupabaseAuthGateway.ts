import { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../../shared/HttpError';
import { AuthGateway } from './AuthGateway';
import { AuthUser, Credentials, Session } from './types';

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string };
}

export class SupabaseAuthGateway implements AuthGateway {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly url: string,
    private readonly apiKey: string
  ) {}

  signIn(credentials: Credentials): Promise<Session> {
    return this.token('password', credentials);
  }

  refresh(refreshToken: string): Promise<Session> {
    return this.token('refresh_token', { refresh_token: refreshToken });
  }

  async signOut(accessToken: string): Promise<void> {
    await fetch(`${this.url}/auth/v1/logout?scope=local`, {
      method: 'POST',
      headers: { apikey: this.apiKey, Authorization: `Bearer ${accessToken}` },
    });
  }

  async verify(accessToken: string): Promise<AuthUser | undefined> {
    const { data, error } = await this.supabase.auth.getClaims(accessToken);
    if (error || !data) return undefined;
    return { id: data.claims.sub, email: String(data.claims.email ?? '') };
  }

  private async token(grantType: string, body: object): Promise<Session> {
    const response = await fetch(`${this.url}/auth/v1/token?grant_type=${grantType}`, {
      method: 'POST',
      headers: { apikey: this.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new HttpError(401, 'Wrong email or password, or the session has ended');
    const token = (await response.json()) as TokenResponse;
    return {
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresAt: token.expires_at * 1000,
      user: { id: token.user.id, email: token.user.email ?? '' },
    };
  }
}
