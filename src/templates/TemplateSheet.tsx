import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Play } from 'lucide-react'
import { Link } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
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
    if (!exercise) return []
    return [{ key: `${entry.exerciseId}-${index}`, exerciseId: exercise.id, name: exercise.name, muscles: exercise.primaryMuscles, sets: entry.sets }]
  })
  return { name: templateDisplayName(template), rows }
}

/** The preview that slides up when you pick a template: what is in it, then Start, Edit or Cancel. */
export default function TemplateSheet({ templateId, onStart, onClose }: TemplateSheetProps) {
  const preview = useLiveQuery(() => loadTemplatePreview(templateId), [templateId])
  if (!preview) return null

  return (
    <BottomSheet title={preview.name} onClose={onClose}>
      <p className="-mt-2 text-sm text-muted-foreground">{t('templates.exerciseCount', { count: preview.rows.length })}</p>
      <ul aria-label={t('templates.sheet.exercises')} className="flex min-h-16 flex-col overflow-y-auto overscroll-contain rounded-2xl bg-card px-3">
        {preview.rows.map((row) => (
          <li key={row.key} className="flex items-center gap-3 border-b border-border py-2 last:border-b-0">
            <ExerciseThumb exerciseId={row.exerciseId} name={row.name} muscles={row.muscles} className="size-9" />
            <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
            <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{t('templates.setCount', { count: row.sets })}</span>
          </li>
        ))}
        {preview.rows.length === 0 && <li className="py-4 text-sm text-muted-foreground">{t('templates.sheet.noExercises')}</li>}
      </ul>
      <button
        type="button"
        onClick={onStart}
        className="flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground"
      >
        <Play aria-hidden="true" className="size-5" />
        {t('templates.sheet.start')}
      </button>
      <Link
        to={`/templates/${templateId}`}
        className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium"
      >
        <Pencil aria-hidden="true" className="size-4" />
        {t('templates.sheet.edit')}
      </Link>
      <button type="button" onClick={onClose} className="min-h-11 shrink-0 text-sm font-medium text-muted-foreground">
        {t('templates.sheet.cancel')}
      </button>
    </BottomSheet>
  )
}
