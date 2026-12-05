import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bookmarkKeys, bookmarksApi } from './api'
import type { Bookmark } from './api'

export function useBookmarks() {
  return useQuery({ queryKey: bookmarkKeys.all, queryFn: bookmarksApi.list })
}

export function useBookmarkActions() {
  const queryClient = useQueryClient()
  const replace = (change: (bookmarks: Bookmark[]) => Bookmark[]) =>
    queryClient.setQueryData<Bookmark[]>(bookmarkKeys.all, (current) =>
      change(current ?? []),
    )

  return {
    add: useMutation({
      mutationFn: bookmarksApi.add,
      onSuccess: (bookmark) => replace((bookmarks) => [bookmark, ...bookmarks]),
    }),
    remove: useMutation({
      mutationFn: bookmarksApi.remove,
      onMutate: (id) =>
        replace((bookmarks) => bookmarks.filter((mark) => mark.id !== id)),
      onError: () =>
        void queryClient.invalidateQueries({ queryKey: bookmarkKeys.all }),
    }),
  }
}
