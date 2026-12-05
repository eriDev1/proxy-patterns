import { Timer } from 'lucide-react'
import { eventAppearance } from '#/features/events/eventAppearance'
import { formatMs } from '#/lib/format'
import { Badge } from '#/ui/Badge'
import { primaryOutcome } from './measureRequest'
import type { OutcomeCounts } from './measureRequest'

interface ResponseBadgeProps {
  elapsedMs: number
  outcomes: OutcomeCounts
}

export function ResponseBadge({ elapsedMs, outcomes }: ResponseBadgeProps) {
  const appearance = eventAppearance[primaryOutcome(outcomes)]
  return (
    <span className="flex items-center gap-2 rounded-md border border-line-secondary bg-card px-2.5 py-1.5 text-xs tabular-nums text-muted-foreground">
      <Timer size={13} />
      {formatMs(elapsedMs)}
      <Badge tone={appearance.tone}>{appearance.label}</Badge>
    </span>
  )
}
