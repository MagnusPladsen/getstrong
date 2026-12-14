import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { useDraft } from '@/lib/use-draft'
import { getStickyNote, setStickyNote } from '@/session/notes-repo'
import { t } from '@/i18n/translate'

interface StickyNoteEditorProps {
  exerciseId: string
}

export function StickyNoteEditor({ exerciseId }: StickyNoteEditorProps) {
  const savedText = useLiveQuery(() => getStickyNote(db, exerciseId), [exerciseId])
  if (savedText === undefined) return null
  return <StickyNoteField exerciseId={exerciseId} savedText={savedText} />
}

function StickyNoteField({ exerciseId, savedText }: StickyNoteEditorProps & { savedText: string }) {
  const [draft, setDraft] = useDraft(savedText)

  return (
    <section data-slot="sticky-note" className="flex flex-col gap-1">
      <label htmlFor={`sticky-note-${exerciseId}`} className="text-lg font-semibold">
        {t('exercises.stickyNote.label')}
      </label>
      <p id={`sticky-note-help-${exerciseId}`} className="text-sm text-muted-foreground">
        {t('exercises.stickyNote.help')}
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
