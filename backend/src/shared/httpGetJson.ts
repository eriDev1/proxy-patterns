import { sleep } from './sleep';
import { UpstreamError } from './UpstreamError';

export type HttpGetJson = (url: string) => Promise<unknown>;

const RETRY_DELAY_MS = 300;

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

function describeCause(error: unknown): string {
  const cause = error instanceof Error ? (error.cause as { code?: string } | undefined) : undefined;
  return cause?.code ?? (error instanceof Error ? error.message : 'unknown error');
}

export function createHttpGetJson(userAgent: string, timeoutMs: number, retries = 1): HttpGetJson {
  const request = (url: string) =>
    fetch(url, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });

  return async (url) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await request(url);
        if (!response.ok) {
          throw new UpstreamError(`Upstream answered with status ${response.status}`, 502);
        }
        return await response.json();
      } catch (error) {
        if (error instanceof UpstreamError) throw error;
        if (isTimeout(error)) {
          throw new UpstreamError(`Upstream did not answer within ${timeoutMs} ms`, 504);
        }
        if (attempt >= retries) {
          throw new UpstreamError(`Upstream could not be reached (${describeCause(error)})`, 502);
        }
        await sleep(RETRY_DELAY_MS);
      }
    }
  };
}
