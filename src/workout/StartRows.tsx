import { Play, RotateCcw } from 'lucide-react'
import { PopularBadge } from '@/community/PopularBadge'
import type { Template } from '@/db/types'
import { formatRelativeDay } from '@/home/relative-day'
import { t } from '@/i18n/translate'
import { templateDisplayName, workoutDisplayName } from '@/templates/template-display-name'
import type { PastWorkout } from './start-choices'

const ROW_CLASS = 'flex min-h-14 w-full items-center gap-3 rounded-xl border border-border bg-card py-2 pl-4 pr-3 text-left active:bg-secondary'
const ROW_ICON_CLASS = 'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary'
/** A long name takes two lines at most, and a word with no spaces breaks instead of widening the row. */
const ROW_NAME_CLASS = 'line-clamp-2 min-w-0 [overflow-wrap:anywhere]'

interface TemplateStartRowProps {
  template: Template
  isPopular: boolean
  onStart: (templateId: string) => void
}

/** One template in a start list, on the Workout page and in the template drawer. A tap starts the workout. */
export function TemplateStartRow({ template, isPopular, onStart }: TemplateStartRowProps) {
  const name = templateDisplayName(template)
  return (
    <button type="button" aria-label={t('workout.start.startNamed', { name })} onClick={() => onStart(template.id)} className={ROW_CLASS}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-x-2 font-medium leading-snug">
          <span className={ROW_NAME_CLASS}>{name}</span>
          {isPopular && <PopularBadge />}
        </span>
        <span className="text-sm text-muted-foreground">{t('templates.exerciseCount', { count: template.exercises.length })}</span>
      </span>
      <span aria-hidden="true" className={ROW_ICON_CLASS}>
        <Play className="size-4 translate-x-px fill-current" />
      </span>
    </button>
  )
}

interface PastWorkoutRowProps {
  workout: PastWorkout
  onRepeat: (sessionId: string) => void
}

/** One finished workout in a start list, on the Workout page and in the repeat drawer. A tap starts a copy. */
export function PastWorkoutRow({ workout: { session, exerciseCount }, onRepeat }: PastWorkoutRowProps) {
  const name = workoutDisplayName(session)
  return (
    <button type="button" aria-label={t('workout.start.repeatNamed', { name })} onClick={() => onRepeat(session.id)} className={ROW_CLASS}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`font-medium leading-snug ${ROW_NAME_CLASS}`}>{name}</span>
        <span className="text-sm text-muted-foreground">
          {formatRelativeDay(session.startedAt)} · {t('templates.exerciseCount', { count: exerciseCount })}
        </span>
      </span>
      <span aria-hidden="true" className={ROW_ICON_CLASS}>
        <RotateCcw className="size-4" />
      </span>
    </button>
  )
}
