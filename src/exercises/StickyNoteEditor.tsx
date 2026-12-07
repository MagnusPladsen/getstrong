import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '@/db/db'
import { getStickyNote, setStickyNote } from '@/session/notes-repo'

interface StickyNoteEditorProps {
  exerciseId: string
}

export function StickyNoteEditor({ exerciseId }: StickyNoteEditorProps) {
  const savedText = useLiveQuery(() => getStickyNote(db, exerciseId), [exerciseId])
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (savedText !== undefined) setDraft(savedText)
  }, [savedText])

  if (savedText === undefined) return null

  return (
    <section data-slot="sticky-note" className="flex flex-col gap-1">
      <label htmlFor={`sticky-note-${exerciseId}`} className="text-lg font-semibold">
        Sticky note
      </label>
      <p id={`sticky-note-help-${exerciseId}`} className="text-sm text-muted-foreground">
        Shows every time you do this exercise
      </p>
      <textarea
        id={`sticky-note-${exerciseId}`}
        aria-describedby={`sticky-note-help-${exerciseId}`}
        value={draft}
        rows={3}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => setStickyNote(db, exerciseId, draft)}
        className="min-h-11 rounded-lg border border-border bg-card p-3"
      />
    </section>
  )
}
