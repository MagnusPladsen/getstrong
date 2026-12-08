import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router'
import { db } from '@/db/db'
import { ProgressSection } from '@/progress/ProgressSection'
import { RepMaxSection } from '@/progress/RepMaxSection'
import type { Muscle } from '@/db/types'
import { getExercise } from './exercise-repo'
import { MuscleDiagram } from './MuscleDiagram'
import { formatMuscleLabel } from './muscles'
import { StickyNoteEditor } from './StickyNoteEditor'
import { ExerciseHistorySection } from './ExerciseHistorySection'
import { ExerciseThumb } from './ExerciseThumb'
import { BackButton } from '@/components/BackButton'

function MuscleChips({ title, muscles }: { title: string; muscles: Muscle[] }) {
  if (muscles.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {muscles.map((muscle) => (
          <li key={muscle} className="rounded-full border border-border bg-card px-3 py-1 text-sm">
            {formatMuscleLabel(muscle)}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function ExerciseDetailPage() {
  const { exerciseId = '' } = useParams()
  const exercise = useLiveQuery(
    async () => (await getExercise(db, exerciseId)) ?? null,
    [exerciseId],
  )

  if (exercise === undefined) return null
  if (exercise === null) return <p className="p-4">Exercise not found</p>

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10">
      <div className="lg:col-span-2">
        <BackButton fallback="/exercises" label="Exercises" />
      </div>
      <header className="flex items-center gap-3 lg:col-span-2">
        <ExerciseThumb exerciseId={exercise.id} name={exercise.name} className="size-16 rounded-xl" />
        <h1 className="flex-1 text-2xl font-bold">{exercise.name}</h1>
        {exercise.isCustom && (
          <Link
            to={`/exercises/${exercise.id}/edit`}
            className="flex min-h-11 items-center rounded-lg border border-border px-4"
          >
            Edit
          </Link>
        )}
      </header>
      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        <MuscleDiagram primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
        <MuscleChips title="Primary muscles" muscles={exercise.primaryMuscles} />
        <MuscleChips title="Secondary muscles" muscles={exercise.secondaryMuscles} />
      </div>
      <div className="flex flex-col gap-4">
        <StickyNoteEditor key={exercise.id} exerciseId={exercise.id} />
        <ProgressSection key={`progress-${exercise.id}`} exercise={exercise} />
        <RepMaxSection key={`rep-max-${exercise.id}`} exercise={exercise} />
        <ExerciseHistorySection key={`history-${exercise.id}`} exercise={exercise} />
        {exercise.instructions.length > 0 && (
          <section aria-label="How to" className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">How to</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              {exercise.instructions.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </main>
  )
}
