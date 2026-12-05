import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { authApi } from './api'

export function useAuth() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const goTo = (to: '/' | '/login') => {
    queryClient.clear()
    void navigate({ to })
  }

  return {
    login: useMutation({
      mutationFn: authApi.login,
      onSuccess: () => goTo('/'),
    }),
    logout: useMutation({
      mutationFn: () => authApi.logout().catch(() => undefined),
      onSettled: () => goTo('/login'),
    }),
  }
}
