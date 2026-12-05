import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiUrl, refreshSession } from '#/lib/http'
import { sourceKeys, sourcesApi } from '#/features/sources/api'
import type { CacheEvent } from '#/features/sources/types'
import { reminderKeys } from '#/features/reminders/api'
import type { ReminderNotification } from '#/features/reminders/api'
import { useToast } from '#/ui/Toast'

interface EventStreamValue {
  events: CacheEvent[]
  connected: boolean
}

const MAX_EVENTS = 500
const REFRESH_DELAY_MS = 250
const RETRY_MS = 2_000

async function readStream(
  signal: AbortSignal,
  onOpen: () => void,
  onMessage: (name: string, data: string) => void,
): Promise<void> {
  const response = await fetch(`${apiUrl()}/events/stream`, {
    signal,
    credentials: 'include',
  })
  if (response.status === 401) await refreshSession()
  if (!response.ok || !response.body) return
  onOpen()
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += value
    const messages = buffer.split('\n\n')
    buffer = messages.pop() ?? ''
    for (const message of messages) {
      const lines = message.split('\n')
      const name = lines.find((line) => line.startsWith('event: '))
      const data = lines.find((line) => line.startsWith('data: '))
      if (name && data) onMessage(name.slice(7), data.slice(6))
    }
  }
}

const EventStreamContext = createContext<EventStreamValue>({
  events: [],
  connected: false,
})

function mergeNewest(
  current: CacheEvent[],
  incoming: CacheEvent[],
): CacheEvent[] {
  const newestId = current.at(0)?.id ?? 0
  const fresh = incoming
    .filter((event) => event.id > newestId)
    .sort((a, b) => b.id - a.id)
  return fresh.length === 0
    ? current
    : [...fresh, ...current].slice(0, MAX_EVENTS)
}

export function EventStreamProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [events, setEvents] = useState<CacheEvent[]>([])
  const [connected, setConnected] = useState(false)
  const refreshTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    let closed = false
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer.current)
      refreshTimer.current = window.setTimeout(
        () => queryClient.invalidateQueries({ queryKey: sourceKeys.all }),
        REFRESH_DELAY_MS,
      )
    }

    sourcesApi
      .recentEvents({})
      .then(
        (history) =>
          !closed && setEvents((current) => mergeNewest(current, history)),
      )
      .catch(() => undefined)

    const controller = new AbortController()
    const connect = async () => {
      while (!controller.signal.aborted) {
        await readStream(
          controller.signal,
          () => setConnected(true),
          (name, data) => {
            if (name === 'notification') {
              const reminder = JSON.parse(data) as ReminderNotification
              toast({ title: reminder.message, body: reminder.title })
              if (
                'Notification' in window &&
                Notification.permission === 'granted'
              ) {
                new Notification(reminder.message, { body: reminder.title })
              }
              void queryClient.invalidateQueries({
                queryKey: reminderKeys.all,
              })
              return
            }
            const event = JSON.parse(data) as CacheEvent
            setEvents((current) => mergeNewest(current, [event]))
            scheduleRefresh()
          },
        ).catch(() => undefined)
        setConnected(false)
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
      }
    }
    void connect()

    const closeStream = () => controller.abort()
    window.addEventListener('pagehide', closeStream)

    return () => {
      closed = true
      window.clearTimeout(refreshTimer.current)
      window.removeEventListener('pagehide', closeStream)
      controller.abort()
    }
  }, [queryClient, toast])

  return (
    <EventStreamContext.Provider value={{ events, connected }}>
      {children}
    </EventStreamContext.Provider>
  )
}

export function useEventStream(): EventStreamValue {
  return useContext(EventStreamContext)
}
