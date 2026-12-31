import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { hasHowToContent } from '@/exercises/how-to-content'
import { HowToThumb } from '@/exercises/HowToThumb'
import type { Exercise, SessionExercise, SetEntry } from '@/db/types'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { formatPrevious } from '@/session/prefill'
import { buildSetBadges } from '@/session/set-kind'

interface SessionExerciseViewProps {
  sessionExercise: SessionExercise
  exercise: Exercise
  sets: SetEntry[]
  unit: WeightUnit
  showRpe: boolean
  supersetLabel?: string
}

/** Read-only card for one exercise of a finished workout: its picture (the how-to button), its done sets and note. */
export function SessionExerciseView({ sessionExercise, exercise, sets, unit, showRpe, supersetLabel }: SessionExerciseViewProps) {
  const doneSets = sets.filter((set) => set.done)
  const badges = buildSetBadges(doneSets)
  const note = sessionExercise.note?.trim()
  return (
    <section aria-label={exercise.name} className="flex flex-col gap-2 rounded-2xl bg-card p-4">
      <div className="flex items-center gap-3">
        {/* As in every list: the picture is the how-to button when there is something to show. */}
        {hasHowToContent(exercise) ? (
          <HowToThumb exercise={exercise} badgeRingClassName="ring-card" className="-my-1 pr-0" />
        ) : (
          <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
        )}
        <Link to={`/exercises/${exercise.id}`} className="-my-1 flex min-h-11 min-w-0 flex-1 items-center gap-1 font-semibold leading-snug">
          <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{exercise.name}</span>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </div>
      {supersetLabel && <p className="-mt-1 text-xs font-medium text-muted-foreground">{supersetLabel}</p>}
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
      {doneSets.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('history.exercise.noSets')}</p>
      ) : (
        <ol className="flex flex-col gap-1">
          {doneSets.map((set, index) => (
            <li key={set.id} className="flex items-center gap-3 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold tabular-nums">{badges[index]}</span>
              <span className="tabular-nums">{formatPrevious(set, exercise.setType, unit, { isShowingUnit: true })}</span>
              {showRpe && set.rpe !== undefined && <span className="ml-auto text-xs text-muted-foreground">{t('history.exercise.rpe', { value: set.rpe })}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
