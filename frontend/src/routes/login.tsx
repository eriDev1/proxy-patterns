import {
  Link,
  createFileRoute,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getSession, signIn } from '#/lib/auth'
import { queryKeys } from '#/lib/queryKeys'
import { AuthShell } from '#/components/AuthShell'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { Field, inputClass } from '#/components/ui/Field'

interface LoginForm {
  email: string
  password: string
}

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    if (typeof window === 'undefined') return
    const session = await getSession()
    if (session) throw redirect({ to: '/books' })
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { register, handleSubmit, formState } = useForm<LoginForm>({
    defaultValues: { email: '', password: '' },
  })

  const loginMutation = useMutation({
    mutationFn: (values: LoginForm) => signIn(values.email, values.password),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.session })
      navigate({ to: '/books' })
    },
  })

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Use your library account."
      footer={
        <>
          New member?{' '}
          <Link
            to="/signup"
            className="font-medium text-zinc-900 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit((values) => loginMutation.mutate(values))}
        className="space-y-4"
      >
        <Field label="Email" error={formState.errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            {...register('email', { required: 'Email is required' })}
            className={inputClass}
          />
        </Field>
        <Field label="Password" error={formState.errors.password?.message}>
          <input
            type="password"
            autoComplete="current-password"
            {...register('password', { required: 'Password is required' })}
            className={inputClass}
          />
        </Field>
        <ErrorMessage message={loginMutation.error?.message} />
        <Button
          type="submit"
          className="w-full"
          disabled={loginMutation.isPending}
        >
          {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthShell>
  )
}
