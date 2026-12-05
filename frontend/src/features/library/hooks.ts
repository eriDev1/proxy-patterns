import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { measureRequest } from '#/features/sources/measureRequest'
import type { MeasuredRequest } from '#/features/sources/measureRequest'
import { libraryApi, libraryKeys } from './api'
import type { Book } from '#/features/catalog/types'
import type { BookChanges, LibraryBook } from './types'

type LibraryData = MeasuredRequest<LibraryBook[]>

export function useLibrary() {
  const query = useQuery({
    queryKey: libraryKeys.all,
    queryFn: () => measureRequest('library', () => libraryApi.list()),
    staleTime: 0,
  })
  const books = query.data?.result ?? []
  const byWorkId = new Map(books.map((book) => [book.workId, book]))
  return { ...query, books, byWorkId }
}

export function useLibraryActions() {
  const queryClient = useQueryClient()
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: libraryKeys.all })

  const optimistic = async (
    change: (books: LibraryBook[]) => LibraryBook[],
  ) => {
    await queryClient.cancelQueries({ queryKey: libraryKeys.all })
    const previous = queryClient.getQueryData<LibraryData>(libraryKeys.all)
    if (previous) {
      queryClient.setQueryData<LibraryData>(libraryKeys.all, {
        ...previous,
        result: change(previous.result),
      })
    }
    return { previous }
  }

  const rollback = (
    _error: Error,
    _variables: unknown,
    context?: { previous?: LibraryData },
  ) => {
    if (context?.previous) {
      queryClient.setQueryData(libraryKeys.all, context.previous)
    }
  }

  return {
    add: useMutation({
      mutationFn: (book: Book) => libraryApi.add(book.workId),
      onMutate: (book) => {
        const now = new Date().toISOString()
        return optimistic((books) => [
          {
            ...book,
            id: `pending-${book.workId}`,
            status: 'to_read',
            addedAt: now,
            updatedAt: now,
          },
          ...books,
        ])
      },
      onSuccess: (entry) =>
        void optimistic((books) =>
          books.map((book) => (book.workId === entry.workId ? entry : book)),
        ),
      onError: rollback,
      onSettled: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, changes }: { id: string; changes: BookChanges }) =>
        libraryApi.update(id, changes),
      onMutate: ({ id, changes }) =>
        optimistic((books) =>
          books.map((book) =>
            book.id === id
              ? {
                  ...book,
                  ...changes,
                  rating:
                    changes.rating === undefined
                      ? book.rating
                      : (changes.rating ?? undefined),
                }
              : book,
          ),
        ),
      onError: rollback,
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => libraryApi.remove(id),
      onMutate: (id) =>
        optimistic((books) => books.filter((book) => book.id !== id)),
      onError: rollback,
      onSettled: refresh,
    }),
  }
}
