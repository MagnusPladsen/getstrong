import type { ReactNode } from 'react'
import { formatSessionDay } from '@/history/format-session'
import type { SharedWorkout } from './profile-snapshot'
import { t } from '@/i18n/translate'

interface SharedWorkoutRowProps {
  workout: SharedWorkout
  isShowingExercises?: boolean
  /** Shown at the end of the row, such as a high-five button. */
  action?: ReactNode
}

/** One workout from someone's public profile: name, day, length and exercises. */
export function SharedWorkoutRow({ workout, isShowingExercises = false, action }: SharedWorkoutRowProps) {
  return (
    <li className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3">
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{workout.name}</span>
        <span className="shrink-0 text-sm text-muted-foreground">{t('social.sharedWorkout.minutes', { count: workout.minutes })}</span>
      </span>
      <span className="text-sm text-muted-foreground">
        {formatSessionDay(workout.startedAt)} · {t('social.sharedWorkout.exercises', { count: workout.exerciseCount })}
      </span>
      {isShowingExercises && workout.exercises.length > 0 && (
        <span className="text-sm text-muted-foreground">{workout.exercises.join(', ')}</span>
      )}
      {action && <span className="flex justify-end">{action}</span>}
    </li>
  )
}
