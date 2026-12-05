import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { readingListApi, readingListKeys } from './api'
import type { NewReadingListEntry, ReadingListChanges } from './types'

export function useReadingList() {
  const query = useQuery({
    queryKey: readingListKeys.all,
    queryFn: readingListApi.list,
  })
  const byWorkId = new Map(
    (query.data ?? []).map((entry) => [entry.workId, entry]),
  )
  return { ...query, byWorkId }
}

export function useReadingListActions() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: readingListKeys.all })

  const add = useMutation({
    mutationFn: (entry: NewReadingListEntry) => readingListApi.add(entry),
    onSuccess: refresh,
  })
  const update = useMutation({
    mutationFn: ({
      id,
      changes,
    }: {
      id: string
      changes: ReadingListChanges
    }) => readingListApi.update(id, changes),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (id: string) => readingListApi.remove(id),
    onSuccess: refresh,
  })

  return { add, update, remove }
}
