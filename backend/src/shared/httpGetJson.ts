import { UpstreamError } from './UpstreamError';

export type HttpGetJson = (url: string) => Promise<unknown>;

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

export function createHttpGetJson(userAgent: string, timeoutMs: number): HttpGetJson {
  return async (url) => {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { 'User-Agent': userAgent, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (isTimeout(error)) {
        throw new UpstreamError(`Upstream did not answer within ${timeoutMs} ms`, 504);
      }
      throw new UpstreamError('Upstream could not be reached', 502);
    }
    if (!response.ok) {
      throw new UpstreamError(`Upstream answered with status ${response.status}`, 502);
    }
    return response.json();
  };
}
