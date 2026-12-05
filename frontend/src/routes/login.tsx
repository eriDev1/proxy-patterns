import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '#/features/auth/useAuth'
import { BRAND_ICON } from '#/layout/navigation'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { Field, inputClass } from '#/ui/Field'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

const COLUMNS = [
  [1, 2, 3, 4, 5, 6],
  [7, 8, 9, 10, 11, 12],
  [13, 14, 15, 16, 17, 1],
  [4, 9, 14, 2, 11, 16],
]

function CoverWall() {
  return (
    <div className="absolute -inset-x-16 -inset-y-24 flex -rotate-6 gap-4">
      {COLUMNS.map((column, index) => (
        <div
          key={index}
          className="flex flex-1 animate-drift flex-col gap-4 motion-reduce:animate-none"
          style={{
            animationDuration: `${70 + index * 15}s`,
            animationDirection: index % 2 ? 'reverse' : 'normal',
          }}
        >
          {[...column, ...column].map((cover, position) => (
            <img
              key={position}
              src={`/covers/${cover}.jpg`}
              alt=""
              className="aspect-[2/3] w-full rounded-md object-cover shadow-2xl ring-1 ring-white/10"
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login } = useAuth()
  const Brand = BRAND_ICON

  function submit(event: FormEvent) {
    event.preventDefault()
    login.mutate({ email: email.trim(), password })
  }

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.15fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#0c0d10] lg:block">
        <CoverWall />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d10] via-[#0c0d10]/70 to-[#0c0d10]/30" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
              <Brand size={16} />
            </span>
            <span className="font-semibold">Bookshelf</span>
          </div>
          <div className="max-w-md animate-rise">
            <h2 className="text-3xl leading-tight font-semibold">
              Every book, one millisecond away.
            </h2>
            <p className="mt-3 text-white/70">
              Search the catalogue and keep your reading list, all served
              through a caching proxy in front of a slow database.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm animate-rise">
          <span className="mb-8 grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground lg:hidden">
            <Brand size={20} />
          </span>
          <h1 className="text-2xl font-semibold text-foreground">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in to your Bookshelf account.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <Field label="Email">
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={`${inputClass} h-10`}
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={`${inputClass} h-10`}
              />
            </Field>
            <ErrorMessage message={login.error?.message} />
            <Button
              type="submit"
              className="h-10 w-full justify-center text-sm"
              disabled={login.isPending}
            >
              {login.isPending ? 'Signing in…' : 'Sign in'}
              {!login.isPending && <ArrowRight size={15} />}
            </Button>
          </form>

          <p className="mt-10 text-xs text-muted-foreground">
            Programimi i Avancuar · UBT
          </p>
        </div>
      </main>
    </div>
  )
}
