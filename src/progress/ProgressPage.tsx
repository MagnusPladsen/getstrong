import { useLiveQuery } from 'dexie-react-hooks'
import { ChartColumn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useSwipePaging } from '@/gestures/use-swipe-paging'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'
import { db } from '@/db/db'
import { BodyweightSection } from './BodyweightSection'
import { ExercisesPanel } from './ExercisesPanel'
import { MeasurementsSection } from './MeasurementsSection'
import { OverviewPanel } from './OverviewPanel'
import { loadProgressSettings, loadTrainingHistory, type ProgressHistory } from './progress-overview'
import { RangePicker } from './RangePicker'
import type { StatsRange } from './stats'
import { readStoredRange, storeRange } from './stored-range'
import { StartOrResumeLink } from '@/session/StartOrResumeLink'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'

/** The workouts and the settings are read apart, so pinning a lift or changing the goal does not read the history again. */
function useProgressHistory(): ProgressHistory | undefined {
  const training = useLiveQuery(() => loadTrainingHistory(db), [])
  const settings = useLiveQuery(() => loadProgressSettings(db), [])
  return useMemo(() => (training && settings ? { ...training, ...settings } : undefined), [training, settings])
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
    <div role="tablist" aria-label={t('progress.page.tabsLabel')} className="grid grid-cols-3 gap-1 rounded-full bg-card p-1 max-[359px]:flex">
      {TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`progress-tab-${tab}`}
          aria-selected={tab === selected}
          aria-controls="progress-panel"
          onClick={() => onSelect(tab)}
          className={cn('min-h-11 rounded-full text-sm font-semibold whitespace-nowrap transition-colors max-[359px]:flex-auto max-[359px]:px-2', tab === selected ? 'bg-secondary text-foreground' : 'text-muted-foreground')}
        >
          {t(`progress.page.tabs.${tab}`)}
        </button>
      ))}
    </div>
  )
}

interface RangeProps {
  range: StatsRange
  onRangeChange: (range: StatsRange) => void
}

function BodyPanel({ range, onRangeChange }: RangeProps) {
  const actionClass = 'flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-card px-3 text-center text-sm font-semibold'
  return (
    <>
      <RangePicker range={range} onChange={onRangeChange} />
      <BodyweightSection range={range} />
      <ProteinTodayCard placement="body" />
      <MeasurementsSection />
      <div className="flex gap-2">
        <Link to="/journal" className={actionClass}>
          {t('progress.page.journal')}
        </Link>
        <Link to="/protein" className={actionClass}>
          {t('progress.page.proteinCalculator')}
        </Link>
      </div>
    </>
  )
}

function TabPanel({ tab, history, ...rangeProps }: { tab: ProgressTab; history: ProgressHistory | undefined } & RangeProps) {
  if (tab === 'body') return <BodyPanel {...rangeProps} />
  // Still reading the workouts: keep the panel empty for a moment, with the title and tabs already on screen.
  if (history === undefined) return null
  if (history.sessions.length === 0) return <NoWorkoutsYet />
  if (tab === 'exercises') return <ExercisesPanel history={history} {...rangeProps} />
  return <OverviewPanel history={history} {...rangeProps} />
}

/** Training charts, the exercises you have logged, and body and food. Swipe sideways to move between the three tabs. */
export default function ProgressPage() {
  const history = useProgressHistory()
  const [range, setRange] = useState(readStoredRange)
  function handleRangeChange(next: StatsRange) {
    setRange(next)
    storeRange(next)
  }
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
    <main className="mx-auto flex max-w-xl flex-col gap-3 overflow-x-clip p-4">
      <h1 className="text-2xl font-bold">{t('progress.page.title')}</h1>
      <ProgressTabs selected={tab} onSelect={handleSelect} />
      <div ref={paging.ref} id="progress-panel" role="tabpanel" aria-labelledby={`progress-tab-${tab}`} className="flex min-h-[60dvh] flex-col gap-3">
        <TabPanel tab={tab} history={history} range={range} onRangeChange={handleRangeChange} />
      </div>
    </main>
  )
}
