import { useLiveQuery } from 'dexie-react-hooks'
import { ChartColumn, ChevronRight, Pin, PinOff } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { cn } from '@/lib/utils'
import { confirmAction } from '@/lib/confirm-action'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { BodyweightSection } from './BodyweightSection'
import { MeasurementsSection } from './MeasurementsSection'
import { StatsSection } from './StatsSection'
import { WeeklyMusclesSection } from './WeeklyMusclesSection'
import { listTrainedExercises } from './progress-data'
import { getPinnedLiftIds, MAX_PINNED_LIFTS, togglePinnedLift } from './pinned-lifts'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'
import { useToday } from '@/lib/use-today'

async function loadProgressList() {
  const trained = await listTrainedExercises(db)
  const exercises = await db.exercises.bulkGet(trained.map((entry) => entry.exerciseId))
  return trained.flatMap((entry, index) => {
    const exercise = exercises[index]
    return exercise
      ? [{ ...entry, name: exercise.name, muscles: exercise.primaryMuscles, isChartable: exercise.setType === 'weight_reps' && !exercise.isAssisted }]
      : []
  })
}

function NoWorkoutsYet() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-10 text-center">
      <ChartColumn aria-hidden="true" className="size-8 text-muted-foreground" />
      <p className="font-medium">No progress yet</p>
      <p className="text-sm text-muted-foreground">Finish a workout to see volume graphs, muscles trained this week and progress per exercise.</p>
      <Link to="/workout" className="flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">
        Start a workout
      </Link>
    </div>
  )
}

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'exercises', label: 'Exercises' },
  { key: 'body', label: 'Body & food' },
] as const
type ProgressTab = (typeof TABS)[number]['key']

function readTab(value: string | null): ProgressTab {
  return TABS.find((tab) => tab.key === value)?.key ?? 'overview'
}

function ProgressTabs({ selected, onSelect }: { selected: ProgressTab; onSelect: (tab: ProgressTab) => void }) {
  return (
    <div role="tablist" aria-label="Progress views" className="grid grid-cols-3 gap-1 rounded-full bg-card p-1">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          id={`progress-tab-${tab.key}`}
          aria-selected={tab.key === selected}
          aria-controls="progress-panel"
          onClick={() => onSelect(tab.key)}
          className={cn('min-h-11 rounded-full text-sm font-semibold', tab.key === selected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

type ProgressEntry = Awaited<ReturnType<typeof loadProgressList>>[number]

function PinButton({ exerciseId, name, isPinned }: { exerciseId: string; name: string; isPinned: boolean }) {
  async function handleToggle() {
    const isDone = await togglePinnedLift(db, exerciseId)
    if (isDone) return
    await confirmAction({ title: `You can pin up to ${MAX_PINNED_LIFTS} lifts`, message: 'Unpin one first.', confirmLabel: 'OK', isDestructive: false })
  }
  const Icon = isPinned ? PinOff : Pin
  return (
    <button
      type="button"
      aria-pressed={isPinned}
      aria-label={isPinned ? `Unpin ${name} from overview` : `Pin ${name} to overview`}
      onClick={() => void handleToggle()}
      className={cn('flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary', isPinned ? 'text-primary' : 'text-muted-foreground')}
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  )
}

function ExerciseList({ entries }: { entries: ProgressEntry[] }) {
  const pinnedIds = useLiveQuery(() => getPinnedLiftIds(db), [], [] as string[])
  return (
    <ul className="flex flex-col">
      {entries.map((entry) => (
        <li key={entry.exerciseId} className="flex items-center gap-1 border-b border-border">
          <Link to={`/exercises/${entry.exerciseId}`} className="flex min-h-16 flex-1 items-center gap-3 py-2">
            <ExerciseThumb exerciseId={entry.exerciseId} name={entry.name} muscles={entry.muscles} />
            <span className="flex flex-1 flex-col">
              <span className="font-medium">{entry.name}</span>
              <span className="text-sm text-muted-foreground">
                {entry.sessionCount} {entry.sessionCount === 1 ? 'workout' : 'workouts'} · last {formatSessionDay(entry.lastDate)}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          </Link>
          {entry.isChartable && <PinButton exerciseId={entry.exerciseId} name={entry.name} isPinned={pinnedIds.includes(entry.exerciseId)} />}
        </li>
      ))}
    </ul>
  )
}

function BodyPanel() {
  const today = useToday()
  const actionClass = 'flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-card px-3 text-sm font-semibold'
  return (
    <>
      <div className="flex gap-2">
        <Link to={`/journal/${today}`} className={actionClass}>
          Log weigh-in
        </Link>
        <Link to="/protein" className={actionClass}>
          Protein calculator
        </Link>
      </div>
      <ProteinTodayCard placement="body" />
      <BodyweightSection />
      <MeasurementsSection />
    </>
  )
}

function TabPanel({ tab, entries }: { tab: ProgressTab; entries: ProgressEntry[] }) {
  if (tab === 'body') return <BodyPanel />
  if (entries.length === 0) return <NoWorkoutsYet />
  if (tab === 'exercises') return <ExerciseList entries={entries} />
  return (
    <>
      <StatsSection />
      <WeeklyMusclesSection />
    </>
  )
}

export default function ProgressPage() {
  const entries = useLiveQuery(loadProgressList, [])
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = readTab(searchParams.get('tab'))
  if (entries === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Progress</h1>
      <ProgressTabs selected={tab} onSelect={(next) => setSearchParams(next === 'overview' ? {} : { tab: next }, { replace: true })} />
      <div id="progress-panel" role="tabpanel" aria-labelledby={`progress-tab-${tab}`} className="flex flex-col gap-3">
        <TabPanel tab={tab} entries={entries} />
      </div>
    </main>
  )
}
