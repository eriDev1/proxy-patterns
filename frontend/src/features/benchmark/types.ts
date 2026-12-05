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
  latency: {
    count: number
    avgMs: number
    p50Ms: number
    p95Ms: number
    p99Ms: number
    maxMs: number
  }
  succeeded: number
  failed: number
  throttled: number
  originCalls: number
  cache: { hits: number; misses: number; coalesced: number; stale: number }
}
