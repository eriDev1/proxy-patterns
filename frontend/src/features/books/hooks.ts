import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { cacheKeys } from '#/features/cache/api'
import { timed } from '#/lib/timed'
import { bookKeys, booksApi } from './api'
import type { BookQuery, NewBook } from './types'

export function useBookPage(query: BookQuery) {
  return useQuery({
    queryKey: bookKeys.page(query),
    queryFn: () => timed(() => booksApi.list(query)),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
}

export function useBookMutations() {
  const queryClient = useQueryClient()
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: bookKeys.all }),
      queryClient.invalidateQueries({ queryKey: cacheKeys.all }),
    ])

  const add = useMutation({
    mutationFn: (book: NewBook) => booksApi.add(book),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (id: string) => booksApi.remove(id),
    onSuccess: refresh,
  })

  return { add, remove }
}
