import { HttpError } from './HttpError';

export type HttpGetJson = (url: string) => Promise<unknown>;

const RETRY_DELAY_MS = 300;

export function createHttpGetJson(userAgent: string, timeoutMs: number, retries = 1): HttpGetJson {
  return async (url) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': userAgent, Accept: 'application/json' },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) throw new HttpError(502, `Upstream answered with status ${response.status}`);
        return await response.json();
      } catch (error) {
        if (error instanceof HttpError) throw error;
        if (error instanceof Error && error.name === 'TimeoutError') {
          throw new HttpError(504, `Upstream did not answer within ${timeoutMs} ms`);
        }
        if (attempt >= retries) throw new HttpError(502, 'Upstream could not be reached');
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  };
}
