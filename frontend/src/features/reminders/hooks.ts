import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reminderKeys, remindersApi } from './api'

export function useReminders() {
  return useQuery({ queryKey: reminderKeys.all, queryFn: remindersApi.list })
}

export function useReminderActions() {
  const queryClient = useQueryClient()
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: reminderKeys.all })

  return {
    create: useMutation({
      mutationFn: remindersApi.create,
      onMutate: () => {
        if ('Notification' in window && Notification.permission === 'default') {
          void Notification.requestPermission()
        }
      },
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: remindersApi.remove,
      onSettled: refresh,
    }),
  }
}
