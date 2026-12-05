import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Play, Scale } from 'lucide-react'
import { ResultCard } from '#/features/benchmark/ResultCard'
import { benchmarkApi } from '#/features/benchmark/api'
import type {
  BenchmarkConfig,
  BenchmarkMode,
  BenchmarkResult,
  Distribution,
} from '#/features/benchmark/types'
import { formatMs } from '#/lib/format'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'
import { RangeField } from '#/ui/RangeField'
import { SegmentedControl } from '#/ui/SegmentedControl'
import { GroupedBars } from '#/ui/charts'

export const Route = createFileRoute('/benchmark')({
  component: BenchmarkPage,
})

const DISTRIBUTIONS = [
  { value: 'zipf', label: 'Zipf (popular queries)' },
  { value: 'uniform', label: 'Uniform' },
] as const

type Results = Partial<Record<BenchmarkMode, BenchmarkResult>>

function ratio(a: number, b: number): string {
  if (a <= 0 || b <= 0) return '–'
  return `${(b / a).toFixed(1)}×`
}

function BenchmarkPage() {
  const [config, setConfig] = useState<BenchmarkConfig>({
    requests: 100,
    concurrency: 10,
    uniqueQueries: 10,
    distribution: 'zipf',
    seed: 42,
  })
  const [results, setResults] = useState<Results>({})
  const [runningMode, setRunningMode] = useState<BenchmarkMode | null>(null)

  const update = (patch: Partial<BenchmarkConfig>) =>
    setConfig((current) => ({ ...current, ...patch }))

  const benchmark = useMutation({
    mutationFn: async (modes: BenchmarkMode[]) => {
      for (const mode of modes) {
        setRunningMode(mode)
        const result = await benchmarkApi.run(mode, config)
        setResults((current) => ({ ...current, [mode]: result }))
      }
    },
    onSettled: () => setRunningMode(null),
  })

  const { proxy, direct } = results

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Benchmark"
        description="Fire a realistic burst of catalogue searches at the server, once through the proxy chain and once straight at the real fetcher."
        actions={
          <>
            <Button
              variant="secondary"
              disabled={benchmark.isPending}
              onClick={() => benchmark.mutate(['proxy'])}
            >
              <Play size={14} /> Proxy only
            </Button>
            <Button
              disabled={benchmark.isPending}
              onClick={() => benchmark.mutate(['proxy', 'direct'])}
            >
              <Scale size={14} /> Compare both
            </Button>
          </>
        }
      />

      <div className="space-y-4">
        <ErrorMessage message={benchmark.error?.message} />
        <div className="grid gap-4 lg:grid-cols-3">
          <Card
            title="Workload"
            description="Seeded, so every run sends exactly the same queries"
          >
            <div className="space-y-5">
              <RangeField
                label="Requests"
                value={config.requests}
                min={20}
                max={500}
                step={10}
                format={String}
                onChange={(requests) => update({ requests })}
              />
              <RangeField
                label="Concurrency"
                value={config.concurrency}
                min={1}
                max={50}
                step={1}
                format={(value) => `${value} workers`}
                onChange={(concurrency) => update({ concurrency })}
              />
              <RangeField
                label="Distinct queries"
                value={config.uniqueQueries}
                min={1}
                max={30}
                step={1}
                format={String}
                hint="Fewer distinct queries means more repeated searches, so more cache hits"
                onChange={(uniqueQueries) => update({ uniqueQueries })}
              />
              <div>
                <div className="mb-2 text-sm font-medium text-foreground">
                  Popularity
                </div>
                <SegmentedControl<Distribution>
                  value={config.distribution}
                  options={DISTRIBUTIONS}
                  onChange={(distribution) => update({ distribution })}
                />
              </div>
            </div>
          </Card>
          <ResultCard
            title="With proxy"
            description="Full chain, starting from an empty cache"
            result={proxy}
            running={runningMode === 'proxy'}
          />
          <ResultCard
            title="Direct"
            description="RealSubject only, no proxy at all"
            result={direct}
            running={runningMode === 'direct'}
          />
        </div>

        {proxy && direct && (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Verdict" description="Same workload, same seed">
              <dl className="grid grid-cols-2 gap-4">
                {[
                  [
                    'Faster at p95',
                    ratio(proxy.latency.p95Ms, direct.latency.p95Ms),
                  ],
                  [
                    'Faster overall',
                    ratio(proxy.durationMs, direct.durationMs),
                  ],
                  [
                    'Throughput gain',
                    ratio(direct.throughputRps, proxy.throughputRps),
                  ],
                  [
                    'Origin calls avoided',
                    String(direct.originCalls - proxy.originCalls),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md bg-paper px-3 py-3">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card
              className="lg:col-span-2"
              title="Latency percentiles"
              description="Lower is better"
            >
              <GroupedBars
                series={[
                  { name: 'Proxy', className: 'bg-primary' },
                  { name: 'Direct', className: 'bg-miss' },
                ]}
                groups={[
                  {
                    label: 'Average',
                    values: [proxy.latency.avgMs, direct.latency.avgMs],
                  },
                  {
                    label: 'p50',
                    values: [proxy.latency.p50Ms, direct.latency.p50Ms],
                  },
                  {
                    label: 'p95',
                    values: [proxy.latency.p95Ms, direct.latency.p95Ms],
                  },
                  {
                    label: 'p99',
                    values: [proxy.latency.p99Ms, direct.latency.p99Ms],
                  },
                ]}
                formatValue={formatMs}
              />
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
