import { useState, type FormEvent } from 'react'
import { db } from '@/db/db'
import type { Session } from '@/db/types'
import { t } from '@/i18n/translate'
import { toDateTimeLocalValue } from '@/lib/dates'
import { updateFinishedSession } from '@/session/session-repo'

const FIELD_CLASS = 'min-h-11 rounded-lg border border-border bg-background px-3'

interface EditSessionFormProps {
  session: Session
  /** Called with true after a save and false after Cancel. */
  onDone: (isSaved: boolean) => void
}

/** Edits a finished workout's name, start time and duration. */
export function EditSessionForm({ session, onDone }: EditSessionFormProps) {
  const [name, setName] = useState(session.name)
  const [start, setStart] = useState(toDateTimeLocalValue(session.startedAt))
  const [duration, setDuration] = useState(String(Math.max(1, Math.round(((session.endedAt ?? session.startedAt) - session.startedAt) / 60_000))))
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      await updateFinishedSession(db, session.id, {
        name,
        startedAt: new Date(start).getTime(),
        durationMin: Number(duration),
      })
      onDone(true)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('history.edit.saveFailed'))
    }
  }

  return (
    <form
      aria-label={t('history.edit.label')}
      onSubmit={(event) => void handleSubmit(event)}
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{t('history.edit.name')}</span>
        <input value={name} onChange={(event) => setName(event.target.value)} className={FIELD_CLASS} />
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-medium">{t('history.edit.started')}</span>
          <input
            type="datetime-local"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className={FIELD_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('history.edit.minutes')}</span>
          <input
            type="number"
            inputMode="numeric"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            className={FIELD_CLASS}
          />
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onDone(false)} className="min-h-11 rounded-xl border border-border font-medium">
          {t('history.edit.cancel')}
        </button>
        <button type="submit" className="min-h-11 rounded-xl bg-primary font-semibold text-primary-foreground">
          {t('history.edit.save')}
        </button>
      </div>
    </form>
  )
}
