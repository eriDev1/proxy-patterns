import { Link, createFileRoute } from '@tanstack/react-router'
import { BellRing, Repeat, Trash2 } from 'lucide-react'
import { ReminderForm } from '#/features/reminders/ReminderForm'
import { useReminderActions, useReminders } from '#/features/reminders/hooks'
import type { Reminder } from '#/features/reminders/api'
import { Badge } from '#/ui/Badge'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/reminders')({
  component: RemindersPage,
})

function when(value: string): string {
  return new Date(value).toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function ReminderList({
  reminders,
  onRemove,
}: {
  reminders: Reminder[]
  onRemove: (id: string) => void
}) {
  if (reminders.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">None</p>
    )
  }
  return (
    <ul className="-mx-5 divide-y divide-line">
      {reminders.map((reminder) => (
        <li
          key={reminder.id}
          className="flex items-center gap-3 px-5 py-3 motion-safe:animate-pop"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-foreground">
              {reminder.message}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {when(reminder.deliveredAt ?? reminder.remindAt)}
              </span>
              {reminder.workId && reminder.title && (
                <Link
                  to="/book/$workId"
                  params={{ workId: reminder.workId }}
                  className="truncate hover:text-foreground hover:underline"
                >
                  {reminder.title}
                </Link>
              )}
            </div>
          </div>
          {reminder.repeat === 'daily' && (
            <Badge tone="primary">
              <Repeat size={11} /> Daily
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-label="Delete reminder"
            onClick={() => onRemove(reminder.id)}
          >
            <Trash2 size={13} />
          </Button>
        </li>
      ))}
    </ul>
  )
}

function RemindersPage() {
  const reminders = useReminders()
  const { remove } = useReminderActions()
  const all = reminders.data ?? []
  const upcoming = all.filter((reminder) => !reminder.deliveredAt)
  const delivered = all.filter((reminder) => reminder.deliveredAt).reverse()

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Reminders"
        description="A background worker checks every 15 seconds and notifies you over the live connection."
      />
      <div className="mb-4 empty:hidden">
        <ErrorMessage
          message={reminders.error?.message ?? remove.error?.message}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card
          className="lg:col-span-2"
          title="New reminder"
          description="Reading habits stick better with a nudge"
        >
          <ReminderForm defaultMessage="Read for 20 minutes" />
        </Card>
        <div className="space-y-4 lg:col-span-3">
          <Card
            title="Upcoming"
            action={<BellRing size={16} className="text-muted-foreground" />}
          >
            <ReminderList
              reminders={upcoming}
              onRemove={(id) => remove.mutate(id)}
            />
          </Card>
          <Card title="Delivered">
            <ReminderList
              reminders={delivered}
              onRemove={(id) => remove.mutate(id)}
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
