import {
  Link,
  createFileRoute,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '#/lib/api'
import { getSession, signIn } from '#/lib/auth'
import { queryKeys } from '#/lib/queryKeys'
import type { MemberType } from '#/lib/types'
import { AuthShell } from '#/components/AuthShell'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { Field, inputClass } from '#/components/ui/Field'

interface SignupForm {
  name: string
  email: string
  password: string
  memberType: MemberType
}

const MEMBER_TYPES: MemberType[] = ['standard', 'student', 'premium']

export const Route = createFileRoute('/signup')({
  beforeLoad: async () => {
    if (typeof window === 'undefined') return
    const session = await getSession()
    if (session) throw redirect({ to: '/books' })
  },
  component: SignupPage,
})

function SignupPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { register, handleSubmit, formState } = useForm<SignupForm>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      memberType: 'standard',
    },
  })

  const signupMutation = useMutation({
    mutationFn: async (values: SignupForm) => {
      await api.post('/auth/signup', values)
      await signIn(values.email, values.password)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.session })
      navigate({ to: '/books' })
    },
  })

  return (
    <AuthShell
      title="Create account"
      subtitle="Join the library as a member."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-zinc-900 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit((values) => signupMutation.mutate(values))}
        className="space-y-4"
      >
        <Field label="Full name" error={formState.errors.name?.message}>
          <input
            {...register('name', { required: 'Name is required' })}
            className={inputClass}
          />
        </Field>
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
            autoComplete="new-password"
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 6, message: 'At least 6 characters' },
            })}
            className={inputClass}
          />
        </Field>
        <Field label="Member type">
          <select {...register('memberType')} className={inputClass}>
            {MEMBER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </Field>
        <ErrorMessage message={signupMutation.error?.message} />
        <Button
          type="submit"
          className="w-full"
          disabled={signupMutation.isPending}
        >
          {signupMutation.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  )
}
