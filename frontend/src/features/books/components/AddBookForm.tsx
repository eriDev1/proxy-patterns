import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { Field, inputClass } from '#/ui/Field'
import type { NewBook } from '#/features/books/types'

interface AddBookFormProps {
  submitting: boolean
  errorMessage?: string
  onSubmit: (book: NewBook) => void
  onCancel: () => void
}

const EMPTY_BOOK: NewBook = { title: '', author: '', isbn: '' }

export function AddBookForm({
  submitting,
  errorMessage,
  onSubmit,
  onCancel,
}: AddBookFormProps) {
  const [book, setBook] = useState(EMPTY_BOOK)

  function update(field: keyof NewBook, value: string) {
    setBook((current) => ({ ...current, [field]: value }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit({
      title: book.title.trim(),
      author: book.author.trim(),
      isbn: book.isbn.trim(),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Title">
        <input
          required
          value={book.title}
          onChange={(event) => update('title', event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Author">
        <input
          required
          value={book.author}
          onChange={(event) => update('author', event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="ISBN">
        <input
          required
          value={book.isbn}
          onChange={(event) => update('isbn', event.target.value)}
          className={inputClass}
        />
      </Field>
      <ErrorMessage message={errorMessage} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Add book'}
        </Button>
      </div>
    </form>
  )
}
