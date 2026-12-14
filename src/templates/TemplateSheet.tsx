import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Play } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { templateDisplayName } from './template-display-name'

interface TemplateSheetProps {
  templateId: string
  onStart: () => void
  onClose: () => void
}

async function loadTemplatePreview(templateId: string) {
  const template = await db.templates.get(templateId)
  if (!template) return null
  const exercises = await db.exercises.bulkGet(template.exercises.map((entry) => entry.exerciseId))
  const rows = template.exercises.flatMap((entry, index) => {
    const exercise = exercises[index]
    return exercise ? [{ key: `${entry.exerciseId}-${index}`, name: exercise.name, sets: entry.sets }] : []
  })
  return { name: templateDisplayName(template), rows }
}

export default function TemplateSheet({ templateId, onStart, onClose }: TemplateSheetProps) {
  const preview = useLiveQuery(() => loadTemplatePreview(templateId), [templateId])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!preview) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 lg:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-sheet-title"
        className="flex max-h-[85dvh] w-full max-w-md flex-col gap-3 rounded-2xl border border-border bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <h2 id="template-sheet-title" className="text-xl font-bold">{preview.name}</h2>
        <ul aria-label={t('templates.sheet.exercises')} className="flex flex-col gap-1 overflow-y-auto text-sm">
          {preview.rows.map((row) => (
            <li key={row.key} className="flex justify-between gap-3 border-b border-border py-2 last:border-b-0">
              <span className="min-w-0 truncate">{row.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {t('templates.setCount', { count: row.sets })}
              </span>
            </li>
          ))}
          {preview.rows.length === 0 && <li className="text-muted-foreground">{t('templates.sheet.noExercises')}</li>}
        </ul>
        <button
          type="button"
          onClick={onStart}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground"
        >
          <Play aria-hidden="true" className="size-5" />
          {t('templates.sheet.start')}
        </button>
        <Link
          to={`/templates/${templateId}`}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium"
        >
          <Pencil aria-hidden="true" className="size-4" />
          {t('templates.sheet.edit')}
        </Link>
        <button type="button" onClick={onClose} className="min-h-11 text-sm text-muted-foreground underline">
          {t('templates.sheet.cancel')}
        </button>
      </div>
    </div>
  )
}
