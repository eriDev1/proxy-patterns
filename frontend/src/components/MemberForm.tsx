import { useForm } from 'react-hook-form'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { Field, inputClass } from '#/components/ui/Field'
import type { Member, MemberType } from '#/lib/types'

export interface MemberFormValues {
  name: string
  email: string
  memberType: MemberType
}

interface MemberFormProps {
  initial?: Member
  submitting?: boolean
  submitLabel?: string
  errorMessage?: string | null
  onSubmit: (values: MemberFormValues) => void | Promise<void>
  onCancel?: () => void
}

const TYPES: MemberType[] = ['standard', 'student', 'premium']

export function MemberForm({
  initial,
  submitting = false,
  submitLabel = 'Save',
  errorMessage,
  onSubmit,
  onCancel,
}: MemberFormProps) {
  const { register, handleSubmit, formState } = useForm<MemberFormValues>({
    defaultValues: {
      name: initial?.name ?? '',
      email: initial?.email ?? '',
      memberType: initial?.member_type ?? 'standard',
    },
  })

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
      <Field label="Name" error={formState.errors.name?.message}>
        <input
          {...register('name', { required: 'Name is required' })}
          className={inputClass}
        />
      </Field>
      <Field label="Email" error={formState.errors.email?.message}>
        <input
          type="email"
          {...register('email', { required: 'Email is required' })}
          className={inputClass}
        />
      </Field>
      <Field label="Type">
        <select {...register('memberType')} className={inputClass}>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </Field>

      <ErrorMessage message={errorMessage} />

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
