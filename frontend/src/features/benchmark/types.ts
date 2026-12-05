export type BenchmarkMode = 'proxy' | 'direct'

export type Distribution = 'zipf' | 'uniform'

export interface BenchmarkConfig {
  requests: number
  concurrency: number
  uniqueQueries: number
  distribution: Distribution
  seed: number
}

export interface BenchmarkResult {
  mode: BenchmarkMode
  requests: number
  concurrency: number
  durationMs: number
  throughputRps: number
  avgMs: number
  p50Ms: number
  p95Ms: number
  p99Ms: number
  originCalls: number
  hits: number
  misses: number
  coalesced: number
  failed: number
  throttled: number
}
