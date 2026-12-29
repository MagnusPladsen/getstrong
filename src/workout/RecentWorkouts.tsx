import { ChevronRight, RotateCcw } from 'lucide-react'
import { Link } from 'react-router'
import type { RecentWorkout } from '@/home/recent-workouts'
import { formatRelativeDay } from '@/home/relative-day'
import { t } from '@/i18n/translate'
import { workoutDisplayName } from '@/templates/template-display-name'

interface RecentWorkoutsProps {
  workouts: RecentWorkout[]
  onRepeat: (sessionId: string) => void
}

function RecentWorkoutRow({ workout, onRepeat }: { workout: RecentWorkout; onRepeat: (sessionId: string) => void }) {
  const { session } = workout
  const name = workoutDisplayName(session)
  return (
    <li className="flex items-center rounded-xl border border-border bg-card pr-2">
      <Link to={`/history/${session.id}`} className="flex min-h-14 min-w-0 flex-1 flex-col justify-center px-4 py-2">
        <span className="truncate font-medium">{name}</span>
        <span className="truncate text-sm text-muted-foreground">
          {formatRelativeDay(session.startedAt)} · {t('templates.exerciseCount', { count: workout.exerciseNames.length })}
        </span>
      </Link>
      <button
        type="button"
        aria-label={t('workout.start.repeatNamed', { name })}
        onClick={() => onRepeat(session.id)}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-sm font-semibold active:opacity-80"
      >
        <RotateCcw aria-hidden="true" className="size-4" />
        {t('workout.start.repeat')}
      </button>
    </li>
  )
}

/** The latest finished workouts on the Start view: tap one to look at it, or repeat it in one tap. */
export function RecentWorkouts({ workouts, onRepeat }: RecentWorkoutsProps) {
  if (workouts.length === 0) return null
  return (
    <section aria-labelledby="recent-workouts-title" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-workouts-title" className="text-lg font-semibold">
          {t('workout.start.recentTitle')}
        </h2>
        <Link to="/history" className="flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-medium text-primary">
          {t('workout.tabs.history')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ul className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
        {workouts.map((workout) => (
          <RecentWorkoutRow key={workout.session.id} workout={workout} onRepeat={onRepeat} />
        ))}
      </ul>
    </section>
  )
}
