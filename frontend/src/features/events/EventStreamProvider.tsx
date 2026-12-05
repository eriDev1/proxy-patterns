import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiUrl } from '#/lib/http'
import { sourceKeys, sourcesApi } from '#/features/sources/api'
import type { CacheEvent } from '#/features/sources/types'

interface EventStreamValue {
  events: CacheEvent[]
  connected: boolean
}

const MAX_EVENTS = 500
const REFRESH_DELAY_MS = 250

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

    const stream = new EventSource(`${apiUrl()}/events/stream`)
    stream.onopen = () => setConnected(true)
    stream.onerror = () => setConnected(false)
    stream.addEventListener('cache', (message) => {
      const event = JSON.parse(
        (message as MessageEvent<string>).data,
      ) as CacheEvent
      setEvents((current) => mergeNewest(current, [event]))
      scheduleRefresh()
    })

    const closeStream = () => stream.close()
    window.addEventListener('pagehide', closeStream)

    return () => {
      closed = true
      window.clearTimeout(refreshTimer.current)
      window.removeEventListener('pagehide', closeStream)
      stream.close()
    }
  }, [queryClient])

  return (
    <EventStreamContext.Provider value={{ events, connected }}>
      {children}
    </EventStreamContext.Provider>
  )
}

export function useEventStream(): EventStreamValue {
  return useContext(EventStreamContext)
}
