export interface Timed<T> {
  result: T
  elapsedMs: number
}

export async function timed<T>(task: () => Promise<T>): Promise<Timed<T>> {
  const startedAt = performance.now()
  const result = await task()
  return { result, elapsedMs: performance.now() - startedAt }
}
