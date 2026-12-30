import { ChevronRight, RotateCcw } from 'lucide-react'
import { Link } from 'react-router'
import { formatDurationMinutes, formatVolume } from '@/history/format-session'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'
import type { RecentWorkout } from './recent-workouts'
import { formatRelativeDay } from './relative-day'

const EXERCISE_NAMES_SHOWN = 3

interface LastWorkoutCardProps {
  workout: RecentWorkout
  unit: WeightUnit
  /** False while another workout is open, since only one can run at a time. */
  canRepeat: boolean
  onRepeat: () => void
}

function describeWorkout(workout: RecentWorkout, unit: WeightUnit): string {
  const facts = [formatRelativeDay(workout.session.startedAt), formatDurationMinutes(workout.durationMs)]
  if (workout.volumeKg > 0) facts.push(formatVolume(workout.volumeKg, unit))
  return facts.join(' · ')
}

/** Home's shortcut to the latest finished workout: open it, repeat it, or go to the full history. */
export function LastWorkoutCard({ workout, unit, canRepeat, onRepeat }: LastWorkoutCardProps) {
  const shownNames = workout.exerciseNames.slice(0, EXERCISE_NAMES_SHOWN)
  const hiddenCount = workout.exerciseNames.length - shownNames.length
  return (
    <section aria-labelledby="last-workout-title" className="flex flex-col overflow-hidden rounded-2xl bg-card">
      <div className="flex items-center justify-between pl-4 pr-2">
        <h2 id="last-workout-title" className="text-sm font-medium text-muted-foreground">
          {t('home.lastWorkout.title')}
        </h2>
        <Link to="/history" className="flex min-h-11 items-center gap-0.5 px-2 text-sm font-medium text-primary">
          {t('home.lastWorkout.history')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <Link to={`/history/${workout.session.id}`} className="flex items-center gap-3 px-4 pb-4">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 text-lg font-semibold leading-snug">{workoutDisplayName(workout.session)}</span>
          <span className="text-sm text-muted-foreground">{describeWorkout(workout, unit)}</span>
          {shownNames.length > 0 && (
            <span className="flex text-sm text-muted-foreground">
              <span className="truncate">{shownNames.join(', ')}</span>
              {hiddenCount > 0 && <span className="shrink-0 pl-1">{t('home.lastWorkout.moreExercises', { count: hiddenCount })}</span>}
            </span>
          )}
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
      {canRepeat && (
        <button
          type="button"
          onClick={onRepeat}
          className="mx-4 mb-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-secondary px-4 font-medium active:opacity-80"
        >
          <RotateCcw aria-hidden="true" className="size-5" />
          {t('home.lastWorkout.repeat')}
        </button>
      )}
    </section>
  )
}
