import { db } from '@/db/db'
import type { Session } from '@/db/types'
import { t } from '@/i18n/translate'
import { useDraft } from '@/lib/use-draft'
import { setSessionComment } from './notes-repo'

export default function SessionCommentField({ session }: { session: Session }) {
  const [draft, setDraft] = useDraft(session.comment)

  function handleBlur() {
    if (draft !== session.comment) void setSessionComment(db, session.id, draft)
  }

  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{t('session.comment.label')}</span>
      <textarea
        value={draft}
        rows={3}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={handleBlur}
        className="min-h-11 rounded-lg border border-border bg-card p-3"
      />
    </label>
  )
}
