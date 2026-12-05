import { useMemo } from 'react'
import { useNow } from '#/lib/useNow'
import type { CacheEvent } from '#/features/sources/types'

export interface SecondBucket {
  label: string
  served: number
  missed: number
}

const SERVED = new Set(['HIT', 'STALE', 'COALESCED'])

export function useEventsPerSecond(
  events: CacheEvent[],
  seconds = 60,
): SecondBucket[] {
  const now = useNow(1000)
  return useMemo(() => {
    const end = Math.floor(now / 1000)
    const buckets: SecondBucket[] = Array.from(
      { length: seconds },
      (_, index) => ({
        label: `${seconds - index}s ago`,
        served: 0,
        missed: 0,
      }),
    )
    for (const event of events) {
      const offset = end - Math.floor(event.at / 1000)
      if (offset < 0 || offset >= seconds) continue
      const bucket = buckets[seconds - 1 - offset]
      if (SERVED.has(event.type)) bucket.served += 1
      else if (event.type === 'MISS') bucket.missed += 1
    }
    return buckets
  }, [events, now, seconds])
}
