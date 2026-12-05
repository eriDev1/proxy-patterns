import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { Field, inputClass } from '#/ui/Field'
import { Modal } from '#/ui/Modal'
import { useBookmarkActions } from './hooks'

interface BookmarkDialogProps {
  open: boolean
  onClose: () => void
  workId: string
  page: number
}

export function BookmarkDialog({
  open,
  onClose,
  workId,
  page,
}: BookmarkDialogProps) {
  const [note, setNote] = useState('')
  const { add } = useBookmarkActions()

  function submit(event: FormEvent) {
    event.preventDefault()
    add.mutate(
      { workId, page, note: note.trim() },
      {
        onSuccess: () => {
          setNote('')
          onClose()
        },
      },
    )
  }

  return (
    <Modal open={open} onClose={onClose} title={`Bookmark page ${page}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Note" hint="Optional, up to 500 characters">
          <textarea
            value={note}
            maxLength={500}
            rows={4}
            autoFocus
            onChange={(event) => setNote(event.target.value)}
            placeholder="Why is this page worth coming back to?"
            className={`${inputClass} h-auto py-2`}
          />
        </Field>
        <ErrorMessage message={add.error?.message} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={add.isPending}>
            {add.isPending ? 'Saving…' : 'Save bookmark'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
