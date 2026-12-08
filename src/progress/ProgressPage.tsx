import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { BodyweightSection } from './BodyweightSection'
import { MeasurementsSection } from './MeasurementsSection'
import { StatsSection } from './StatsSection'
import { WeeklyMusclesSection } from './WeeklyMusclesSection'
import { listTrainedExercises } from './progress-data'
import { BackButton } from '@/components/BackButton'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'

async function loadProgressList() {
  const trained = await listTrainedExercises(db)
  const exercises = await db.exercises.bulkGet(trained.map((entry) => entry.exerciseId))
  return trained.flatMap((entry, index) => {
    const exercise = exercises[index]
    return exercise ? [{ ...entry, name: exercise.name }] : []
  })
}

export default function ProgressPage() {
  const entries = useLiveQuery(loadProgressList, [])
  if (entries === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Progress</h1>
      <h2 className="text-lg font-semibold">Graphs</h2>
      <StatsSection />
      <WeeklyMusclesSection />
      <BodyweightSection />
      <MeasurementsSection />
      <h2 className="text-lg font-semibold">Exercises</h2>
      {entries.length === 0 ? (
        <p className="text-muted-foreground">Finish a workout to see your progress per exercise here.</p>
      ) : (
        <ul className="flex flex-col">
          {entries.map((entry) => (
            <li key={entry.exerciseId}>
              <Link
                to={`/exercises/${entry.exerciseId}`}
                className="flex min-h-16 items-center gap-3 border-b border-border py-2"
              >
                <ExerciseThumb exerciseId={entry.exerciseId} name={entry.name} />
                <span className="flex flex-1 flex-col">
                  <span className="font-medium">{entry.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {entry.sessionCount} {entry.sessionCount === 1 ? 'workout' : 'workouts'} · last{' '}
                    {formatSessionDay(entry.lastDate)}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
