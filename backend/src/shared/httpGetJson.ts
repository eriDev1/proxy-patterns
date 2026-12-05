import { UpstreamError } from './UpstreamError';

export type HttpGetJson = (url: string) => Promise<unknown>;

export function createHttpGetJson(userAgent: string, timeoutMs: number): HttpGetJson {
  return async (url) => {
    const response = await fetch(url, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      throw new UpstreamError(url, response.status);
    }
    return response.json();
  };
}
