import { ArrowRight, Database, Monitor, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PlaygroundOutcome } from '#/features/cache/usePlayground'
import { formatMs } from '#/lib/format'

interface ProxyFlowProps {
  outcome?: PlaygroundOutcome
  latencyMs: number
}

type NodeState = 'idle' | 'active' | 'skipped'

const nodeClasses: Record<NodeState, string> = {
  idle: 'border-zinc-200 bg-white text-zinc-700',
  active: 'border-zinc-900 bg-zinc-900 text-white shadow-lg shadow-zinc-900/10',
  skipped: 'border-dashed border-zinc-200 bg-zinc-50 text-zinc-400',
}

const outcomeCaption: Record<PlaygroundOutcome, string> = {
  HIT: 'Served from memory. The DataFetcher was never called.',
  MISS: 'Cache miss. The proxy forwarded the call to the slow DataFetcher and stored the result.',
  COALESCED:
    'Joined a request already in flight. No extra call reached the DataFetcher.',
}

export function ProxyFlow({ outcome, latencyMs }: ProxyFlowProps) {
  const reachesFetcher = outcome === 'MISS'
  const fetcherState: NodeState = !outcome
    ? 'idle'
    : reachesFetcher
      ? 'active'
      : 'skipped'
  const proxyState: NodeState = outcome ? 'active' : 'idle'

  return (
    <div>
      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
        <FlowNode
          icon={Monitor}
          title="Client"
          subtitle="Use case · UI"
          state={proxyState}
        />
        <Connector active={!!outcome} />
        <FlowNode
          icon={ShieldCheck}
          title="CacheProxy"
          subtitle="TTL · LRU · coalescing"
          state={proxyState}
        />
        <Connector active={reachesFetcher} />
        <FlowNode
          icon={Database}
          title="DataFetcher"
          subtitle={`Supabase + ${formatMs(latencyMs)}`}
          state={fetcherState}
        />
      </div>
      <p className="mt-4 min-h-5 text-xs text-zinc-500">
        {outcome
          ? outcomeCaption[outcome]
          : 'Both classes implement IDataFetcher, so the client cannot tell them apart.'}
      </p>
    </div>
  )
}

interface FlowNodeProps {
  icon: LucideIcon
  title: string
  subtitle: string
  state: NodeState
}

function FlowNode({ icon: Icon, title, subtitle, state }: FlowNodeProps) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 transition-all duration-300 ${nodeClasses[state]}`}
    >
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon size={15} />
        {title}
      </div>
      <div
        className={`mt-0.5 text-[11px] ${state === 'active' ? 'text-zinc-300' : 'text-zinc-400'}`}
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
      className={`transition-colors duration-300 ${active ? 'text-zinc-900' : 'text-zinc-300'}`}
    />
  )
}
