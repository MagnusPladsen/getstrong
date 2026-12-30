import { useLiveQuery } from 'dexie-react-hooks'
import { ChartColumn, ChevronRight, Pin, PinOff } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { useSwipePaging } from '@/gestures/use-swipe-paging'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'
import { confirmAction } from '@/lib/confirm-action'
import { db } from '@/db/db'
import { formatSessionDay } from '@/history/format-session'
import { BodyweightSection } from './BodyweightSection'
import { MeasurementsSection } from './MeasurementsSection'
import { StatsSection } from './StatsSection'
import { TrainingTotals } from './TrainingTotals'
import { StartOrResumeLink } from '@/session/StartOrResumeLink'
import { WeeklyMusclesSection } from './WeeklyMusclesSection'
import { listTrainedExercises } from './progress-data'
import { getPinnedLiftIds, MAX_PINNED_LIFTS, togglePinnedLift } from './pinned-lifts'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'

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
      <p className="font-medium">{t('progress.page.emptyTitle')}</p>
      <p className="text-sm text-muted-foreground">{t('progress.page.emptyBody')}</p>
      <StartOrResumeLink />
    </div>
  )
}

const TABS = ['overview', 'exercises', 'body'] as const
type ProgressTab = (typeof TABS)[number]

function readTab(value: string | null): ProgressTab {
  return TABS.find((tab) => tab === value) ?? 'overview'
}

function ProgressTabs({ selected, onSelect }: { selected: ProgressTab; onSelect: (tab: ProgressTab) => void }) {
  return (
    <div role="tablist" aria-label={t('progress.page.tabsLabel')} className="grid grid-cols-3 gap-1 rounded-full bg-card p-1">
      {TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`progress-tab-${tab}`}
          aria-selected={tab === selected}
          aria-controls="progress-panel"
          onClick={() => onSelect(tab)}
          className={cn('min-h-11 rounded-full text-sm font-semibold transition-colors', tab === selected ? 'bg-secondary text-foreground' : 'text-muted-foreground')}
        >
          {t(`progress.page.tabs.${tab}`)}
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
    await confirmAction({
      title: t('progress.exerciseList.pinLimitTitle', { count: MAX_PINNED_LIFTS }),
      message: t('progress.exerciseList.pinLimitMessage'),
      confirmLabel: t('progress.exerciseList.ok'),
      isDestructive: false,
    })
  }
  const Icon = isPinned ? PinOff : Pin
  return (
    <button
      type="button"
      aria-pressed={isPinned}
      aria-label={t(isPinned ? 'progress.exerciseList.unpin' : 'progress.exerciseList.pin', { name })}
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
    <>
      <p className="text-sm text-muted-foreground">{t('progress.exerciseList.hint')}</p>
      <ul className="flex flex-col">
      {entries.map((entry) => (
        <li key={entry.exerciseId} className="flex items-center gap-1 border-b border-border">
          <Link to={`/exercises/${entry.exerciseId}`} className="flex min-h-16 flex-1 items-center gap-3 py-2">
            <ExerciseThumb exerciseId={entry.exerciseId} name={entry.name} muscles={entry.muscles} />
            <span className="flex flex-1 flex-col">
              <span className="font-medium">{entry.name}</span>
              <span className="text-sm text-muted-foreground">
                {t('progress.exerciseList.summary', { count: entry.sessionCount, date: formatSessionDay(entry.lastDate) })}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          </Link>
          {entry.isChartable ? (
            <PinButton exerciseId={entry.exerciseId} name={entry.name} isPinned={pinnedIds.includes(entry.exerciseId)} />
          ) : (
            <span aria-hidden="true" className="size-11 shrink-0" />
          )}
        </li>
      ))}
      </ul>
    </>
  )
}

function BodyPanel() {
  const actionClass = 'flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-card px-3 text-sm font-semibold'
  return (
    <>
      <div className="flex gap-2">
        <Link to="/journal" className={actionClass}>
          {t('progress.page.journal')}
        </Link>
        <Link to="/protein" className={actionClass}>
          {t('progress.page.proteinCalculator')}
        </Link>
      </div>
      <ProteinTodayCard placement="body" />
      <BodyweightSection />
      <MeasurementsSection />
    </>
  )
}

function TabPanel({ tab, entries }: { tab: ProgressTab; entries: ProgressEntry[] | undefined }) {
  if (tab === 'body') return <BodyPanel />
  // Still reading the workouts: keep the panel empty for a moment, with the title and tabs already on screen.
  if (entries === undefined) return null
  if (entries.length === 0) return <NoWorkoutsYet />
  if (tab === 'exercises') return <ExerciseList entries={entries} />
  return (
    <>
      <TrainingTotals />
      <StatsSection />
      <WeeklyMusclesSection />
    </>
  )
}

/** Training charts, the exercises you have logged, and body and food. Swipe sideways to move between the three tabs. */
export default function ProgressPage() {
  const entries = useLiveQuery(loadProgressList, [])
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = readTab(searchParams.get('tab'))
  const tabIndex = TABS.indexOf(tab)
  const showTab = (next: ProgressTab) => setSearchParams(next === 'overview' ? {} : { tab: next }, { replace: true })
  const paging = useSwipePaging({
    onPrevious: () => showTab(TABS[tabIndex - 1]),
    onNext: () => showTab(TABS[tabIndex + 1]),
    canGoPrevious: tabIndex > 0,
    canGoNext: tabIndex < TABS.length - 1,
  })
  function handleSelect(next: ProgressTab) {
    if (next === tab) return
    showTab(next)
    paging.slideIn(TABS.indexOf(next) > tabIndex ? 'next' : 'previous')
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 overflow-x-clip p-4">
      <h1 className="text-2xl font-bold">{t('progress.page.title')}</h1>
      <ProgressTabs selected={tab} onSelect={handleSelect} />
      <div ref={paging.ref} id="progress-panel" role="tabpanel" aria-labelledby={`progress-tab-${tab}`} className="flex min-h-[60dvh] flex-col gap-4">
        <TabPanel tab={tab} entries={entries} />
      </div>
    </main>
  )
}
