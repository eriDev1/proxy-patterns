import { ArrowRight, Database, Monitor, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatMs } from '#/lib/format'
import type { Outcome } from '#/features/sources/measureRequest'
import type { SourceSummary } from '#/features/sources/types'
import { cn } from '#/ui/cn'

interface ProxyFlowProps {
  outcome?: Outcome
  source?: SourceSummary
}

type NodeState = 'idle' | 'active' | 'skipped'

const nodeClasses: Record<NodeState, string> = {
  idle: 'border-line-secondary bg-card text-foreground',
  active: 'border-primary bg-primary text-primary-foreground',
  skipped: 'border-dashed border-line-secondary bg-paper text-muted-foreground',
}

const captions: Record<Outcome, string> = {
  HIT: 'Served from memory. The real fetcher was never called.',
  MISS: 'Cache miss. The proxy forwarded the call to the slow real fetcher and stored the result.',
  STALE:
    'Served an expired value instantly while a background refresh updates the cache.',
  COALESCED:
    'Joined a request already in flight. No extra call reached the real fetcher.',
}

export function ProxyFlow({ outcome, source }: ProxyFlowProps) {
  const reachesFetcher = outcome === 'MISS'
  const fetcherState: NodeState = !outcome
    ? 'idle'
    : reachesFetcher
      ? 'active'
      : 'skipped'
  const proxyState: NodeState = outcome ? 'active' : 'idle'
  const latency = source?.settings.latencyMs
  const fetcherSubtitle =
    latency === null || latency === undefined
      ? 'over the internet'
      : `+ ${formatMs(latency)} latency`

  return (
    <div>
      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
        <FlowNode
          icon={Monitor}
          title="Client"
          subtitle="route handler"
          state={proxyState}
        />
        <Connector active={!!outcome} />
        <FlowNode
          icon={ShieldCheck}
          title="CacheProxy"
          subtitle={`TTL · ${source?.settings.evictionPolicy.toUpperCase() ?? 'LRU'} · coalescing`}
          state={proxyState}
        />
        <Connector active={reachesFetcher} />
        <FlowNode
          icon={Database}
          title={source?.label ?? 'Real fetcher'}
          subtitle={fetcherSubtitle}
          state={fetcherState}
        />
      </div>
      <p className="mt-4 min-h-5 text-sm text-muted-foreground">
        {outcome
          ? captions[outcome]
          : 'The client only sees IDataFetcher, so it cannot tell the proxy from the real fetcher.'}
      </p>
    </div>
  )
}

function FlowNode({
  icon: Icon,
  title,
  subtitle,
  state,
}: {
  icon: LucideIcon
  title: string
  subtitle: string
  state: NodeState
}) {
  return (
    <div
      className={cn(
        'rounded-lg border px-4 py-3 transition-colors duration-300',
        nodeClasses[state],
      )}
    >
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon size={15} />
        <span className="truncate">{title}</span>
      </div>
      <div
        className={cn(
          'mt-0.5 truncate text-xs',
          state === 'active' ? 'opacity-75' : 'text-muted-foreground',
        )}
      >
        {subtitle}
      </div>
    </div>
  )
}

function Connector({ active }: { active: boolean }) {
  return (
    <ArrowRight
      size={16}
      className={cn(
        'transition-colors duration-300',
        active ? 'text-primary' : 'text-line-secondary',
      )}
    />
  )
}
