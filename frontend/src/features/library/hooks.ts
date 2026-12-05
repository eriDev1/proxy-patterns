import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { measureRequest } from '#/features/sources/measureRequest'
import { libraryApi, libraryKeys } from './api'
import type { BookChanges } from './types'

export function useLibrary() {
  const query = useQuery({
    queryKey: libraryKeys.all,
    queryFn: () => measureRequest('library', () => libraryApi.list()),
  })
  const books = query.data?.result ?? []
  const byWorkId = new Map(books.map((book) => [book.workId, book]))
  return { ...query, books, byWorkId }
}

export function useLibraryActions() {
  const queryClient = useQueryClient()
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: libraryKeys.all })

  return {
    add: useMutation({
      mutationFn: (workId: string) => libraryApi.add(workId),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, changes }: { id: string; changes: BookChanges }) =>
        libraryApi.update(id, changes),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: string) => libraryApi.remove(id),
      onSuccess,
    }),
  }
}
