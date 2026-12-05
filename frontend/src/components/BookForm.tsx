import { useForm } from 'react-hook-form'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { Field, inputClass } from '#/components/ui/Field'
import type { Book } from '#/lib/types'

export interface BookFormValues {
  title: string
  author: string
  isbn: string
}

interface BookFormProps {
  initial?: Book
  submitting?: boolean
  submitLabel?: string
  errorMessage?: string | null
  onSubmit: (values: BookFormValues) => void | Promise<void>
  onCancel?: () => void
}

export function BookForm({
  initial,
  submitting = false,
  submitLabel = 'Save',
  errorMessage,
  onSubmit,
  onCancel,
}: BookFormProps) {
  const { register, handleSubmit, formState } = useForm<BookFormValues>({
    defaultValues: {
      title: initial?.title ?? '',
      author: initial?.author ?? '',
      isbn: initial?.isbn ?? '',
    },
  })

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
      <Field label="Title" error={formState.errors.title?.message}>
        <input
          {...register('title', { required: 'Title is required' })}
          className={inputClass}
        />
      </Field>
      <Field label="Author" error={formState.errors.author?.message}>
        <input
          {...register('author', { required: 'Author is required' })}
          className={inputClass}
        />
      </Field>
      <Field label="ISBN" error={formState.errors.isbn?.message}>
        <input
          {...register('isbn', { required: 'ISBN is required' })}
          className={inputClass}
        />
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
