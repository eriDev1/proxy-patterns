import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { Field, inputClass } from '#/ui/Field'
import { SegmentedControl } from '#/ui/SegmentedControl'
import type { Repeat } from './api'
import { useReminderActions } from './hooks'

interface ReminderFormProps {
  workId?: string
  defaultMessage?: string
  onDone?: () => void
}

const REPEATS = [
  { value: 'none', label: 'Once' },
  { value: 'daily', label: 'Every day' },
] as const

function inMinutes(minutes: number): string {
  const date = new Date(Date.now() + minutes * 60_000)
  date.setSeconds(0, 0)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function ReminderForm({
  workId,
  defaultMessage = '',
  onDone,
}: ReminderFormProps) {
  const [message, setMessage] = useState(defaultMessage)
  const [when, setWhen] = useState(() => inMinutes(60))
  const [repeat, setRepeat] = useState<Repeat>('none')
  const { create } = useReminderActions()

  function submit(event: FormEvent) {
    event.preventDefault()
    create.mutate(
      {
        workId,
        message: message.trim(),
        remindAt: new Date(when).toISOString(),
        repeat,
      },
      {
        onSuccess: () => {
          setMessage(defaultMessage)
          onDone?.()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Remind me to">
        <input
          required
          maxLength={200}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Read for 20 minutes"
          className={inputClass}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <Field label="When">
          <input
            type="datetime-local"
            required
            value={when}
            min={inMinutes(1)}
            onChange={(event) => setWhen(event.target.value)}
            className={inputClass}
          />
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-foreground">
            Repeat
          </span>
          <SegmentedControl<Repeat>
            value={repeat}
            options={REPEATS}
            onChange={setRepeat}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[
          ['In 1 min', 1],
          ['In 1 hour', 60],
          ['Tonight', 0],
          ['Tomorrow', 24 * 60],
        ].map(([label, minutes]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              if (minutes !== 0) return setWhen(inMinutes(Number(minutes)))
              const tonight = new Date()
              tonight.setHours(20, 0, 0, 0)
              if (tonight.getTime() < Date.now())
                tonight.setDate(tonight.getDate() + 1)
              setWhen(inMinutes((tonight.getTime() - Date.now()) / 60_000))
            }}
            className="rounded-md border border-line-secondary bg-card px-2 py-0.5 text-xs text-foreground hover:bg-paper"
          >
            {label}
          </button>
        ))}
      </div>
      <ErrorMessage message={create.error?.message} />
      <div className="flex justify-end">
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? 'Saving…' : 'Set reminder'}
        </Button>
      </div>
    </form>
  )
}
