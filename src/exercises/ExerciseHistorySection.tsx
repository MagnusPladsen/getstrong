import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { formatSessionDay } from '@/history/format-session'
import { listExerciseSessions } from '@/progress/progress-data'
import { formatPrevious } from '@/session/prefill'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'

const INITIAL_SESSIONS = 5
const WEIGHTED_SET_TYPES = new Set(['weight_reps', 'bodyweight_reps', 'weight_distance'])

interface ExerciseHistorySectionProps {
  exercise: Exercise
  /** Scroll margin for pages that jump here under a sticky bar. */
  scrollClassName?: string
}

/** Past workouts that included this exercise, newest first. */
export function ExerciseHistorySection({ exercise, scrollClassName = 'scroll-mt-4' }: ExerciseHistorySectionProps) {
  const [isShowingAll, setIsShowingAll] = useState(false)
  const data = useLiveQuery(
    async () => ({
      sessions: (await listExerciseSessions(db, exercise.id)).reverse(),
      unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    }),
    [exercise.id],
  )
  if (data === undefined) return null
  const visible = isShowingAll ? data.sessions : data.sessions.slice(0, INITIAL_SESSIONS)
  const hiddenCount = data.sessions.length - visible.length

  return (
    <section id="exercise-history" aria-labelledby="exercise-history-heading" className={cn('flex flex-col gap-3', scrollClassName)}>
      <div className="flex items-baseline justify-between">
        <h2 id="exercise-history-heading" className="text-lg font-semibold">{t('exercises.detail.history')}</h2>
        {data.sessions.length > 0 && WEIGHTED_SET_TYPES.has(exercise.setType) && <p className="text-sm text-muted-foreground">{t('exercises.history.weightsIn', { unit: data.unit })}</p>}
      </div>
      {data.sessions.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('exercises.history.empty')}</p>
      )}
      <ul className="flex flex-col gap-2">
        {visible.map((session) => (
          <li key={session.sessionId}>
            <Link
              to={`/history/${session.sessionId}`}
              className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-medium">{session.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{formatSessionDay(session.date)}</span>
              </span>
              <ol className="flex flex-col text-sm tabular-nums">
                {session.sets.map((set, index) => (
                  <li key={set.id} className="flex gap-3">
                    <span className="w-4 text-muted-foreground">{index + 1}</span>
                    {formatPrevious(set, exercise.setType, data.unit)}
                  </li>
                ))}
              </ol>
            </Link>
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsShowingAll(true)}
          className="min-h-11 self-start text-sm font-medium text-primary underline"
        >
          {t('exercises.history.showOlder', { count: hiddenCount })}
        </button>
      )}
    </section>
  )
}
