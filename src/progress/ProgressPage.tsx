import { useLiveQuery } from 'dexie-react-hooks'
import { ChartColumn, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { BodyweightSection } from './BodyweightSection'
import { MeasurementsSection } from './MeasurementsSection'
import { StatsSection } from './StatsSection'
import { WeeklyMusclesSection } from './WeeklyMusclesSection'
import { listTrainedExercises } from './progress-data'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'

async function loadProgressList() {
  const trained = await listTrainedExercises(db)
  const exercises = await db.exercises.bulkGet(trained.map((entry) => entry.exerciseId))
  return trained.flatMap((entry, index) => {
    const exercise = exercises[index]
    return exercise ? [{ ...entry, name: exercise.name, muscles: exercise.primaryMuscles }] : []
  })
}

function NoWorkoutsYet() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-10 text-center">
      <ChartColumn aria-hidden="true" className="size-8 text-muted-foreground" />
      <p className="font-medium">No progress yet</p>
      <p className="text-sm text-muted-foreground">Finish a workout to see volume graphs, muscles trained this week and progress per exercise.</p>
      <Link to="/" className="flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">
        Start a workout
      </Link>
    </div>
  )
}

export default function ProgressPage() {
  const entries = useLiveQuery(loadProgressList, [])
  if (entries === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Progress</h1>
      {entries.length === 0 ? (
        <NoWorkoutsYet />
      ) : (
        <>
          <h2 className="text-lg font-semibold">Graphs</h2>
          <StatsSection />
          <WeeklyMusclesSection />
        </>
      )}
      <BodyweightSection />
      <MeasurementsSection />
      {entries.length > 0 && <h2 className="text-lg font-semibold">Exercises</h2>}
      {entries.length > 0 && (
        <ul className="flex flex-col">
          {entries.map((entry) => (
            <li key={entry.exerciseId}>
              <Link
                to={`/exercises/${entry.exerciseId}`}
                className="flex min-h-16 items-center gap-3 border-b border-border py-2"
              >
                <ExerciseThumb exerciseId={entry.exerciseId} name={entry.name} muscles={entry.muscles} />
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
