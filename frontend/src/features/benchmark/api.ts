import { http } from '#/lib/http'
import type { BenchmarkConfig, BenchmarkMode, BenchmarkResult } from './types'

export const benchmarkApi = {
  run: (mode: BenchmarkMode, config: BenchmarkConfig) =>
    http.post<BenchmarkResult>('/benchmark', {
      mode,
      ...config,
      coldStart: true,
    }),
}
