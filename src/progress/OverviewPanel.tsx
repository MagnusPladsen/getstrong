import { Check, ChevronRight, Flame, Trophy } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { formatSessionDay } from '@/history/format-session'
import { intlLocale, t } from '@/i18n/translate'
import { formatTrainingTime, formatWeekStreak } from '@/lib/format-totals'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { formatLifted } from '@/profile/xp-format'
import { formatPrevious } from '@/session/prefill'
import { StartOrResumeLink } from '@/session/StartOrResumeLink'
import { useXpProfile } from '@/xp/load-xp'
import type { XpProfile } from '@/xp/xp-engine'
import { BarChart } from './BarChart'
import { ChangeBadge } from './ChangeBadge'
import { ConsistencyGrid } from './ConsistencyGrid'
import { dateFormat, numberFormat } from './intl-cache'
import { LiftTrendRow } from './LiftTrendRow'
import { MuscleBalance } from './MuscleBalance'
import { buildOverview, MIN_WORKOUTS_FOR_TRENDS, type Change, type ChartBucket, type ProgressHistory, type ProgressOverview } from './progress-overview'
import { RangePicker } from './RangePicker'
import type { BucketSize, StatsRange } from './stats'

const MAX_GOAL_SEGMENTS = 7
const RECORDS_SHOWN = 3
const CHART_HEIGHT = 92
/** From ten hours up the time tile drops the decimal, so it fits a narrow phone in every language. */
const WHOLE_HOURS_FROM_MINUTES = 600

function Card({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={cn('flex flex-col gap-2 rounded-2xl bg-card p-4', className)}>
      {children}
    </section>
  )
}

/** This week against the weekly goal, and the streak. The first thing on the page. */
function WeekCard({ done, goal, streak, hasShortWorkout }: { done: number; goal: number; streak: number | undefined; hasShortWorkout: boolean }) {
  const remaining = Math.max(0, goal - done)
  const segments = goal <= MAX_GOAL_SEGMENTS ? goal : 1
  const filled = goal <= MAX_GOAL_SEGMENTS ? Math.min(done, goal) : done >= goal ? 1 : 0
  return (
    <Card label={t('progress.week.title')} className="gap-1.5 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="whitespace-nowrap text-sm font-medium text-muted-foreground">{t('progress.week.title')}</h2>
        {streak !== undefined && (
          <span className="flex items-center gap-1 text-sm font-semibold">
            <Flame aria-hidden="true" className={cn('size-4', streak > 0 ? 'text-primary' : 'text-muted-foreground')} />
            {formatWeekStreak(streak)}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-3">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-bold leading-none tabular-nums">{t('progress.week.ofGoal', { done, goal })}</span>
          <span className="text-sm text-muted-foreground">{t('progress.week.label')}</span>
        </p>
        <p className="flex items-center gap-1 text-sm font-medium">
          {remaining === 0 && <Check aria-hidden="true" className="size-4 text-primary" strokeWidth={3} />}
          {remaining === 0 ? t('progress.week.goalReached') : t('progress.week.toGo', { count: remaining })}
        </p>
      </div>
      <div aria-hidden="true" className="mt-1 flex gap-1.5">
        {Array.from({ length: segments }, (_, index) => (
          <span key={index} className={cn('h-2 flex-1 rounded-full', index < filled ? 'bg-primary' : 'bg-muted')} />
        ))}
      </div>
      {/* The chart below shows every finished workout, so say why one of them is missing from this count. */}
      {hasShortWorkout && <p className="mt-1 text-xs text-muted-foreground">{t('progress.week.shortNote')}</p>}
    </Card>
  )
}

const CHART_METRICS = ['workouts', 'volume', 'time'] as const
type ChartMetric = (typeof CHART_METRICS)[number]

const BUCKET_LABEL: Record<BucketSize, Intl.DateTimeFormatOptions> = {
  day: { weekday: 'short', day: 'numeric' },
  week: { day: 'numeric', month: 'short' },
  month: { month: 'short', year: 'numeric' },
}

function signedPercent(ratio: number): string {
  return numberFormat({ style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' }).format(ratio)
}

function plainPercent(ratio: number): string {
  return numberFormat({ style: 'percent', maximumFractionDigits: 0 }).format(Math.abs(ratio))
}

/** The change in plain words, for the metric the chart shows. */
function describeChange(metric: ChartMetric, change: Change): string {
  if (metric === 'workouts') {
    if (change.difference === 0) return t('progress.compare.same')
    return t(change.difference > 0 ? 'progress.compare.workoutsMore' : 'progress.compare.workoutsFewer', { count: Math.abs(change.difference) })
  }
  if (Math.round(change.ratio * 100) === 0) return t('progress.compare.same')
  const direction = change.ratio > 0 ? 'More' : 'Less'
  return t(`progress.compare.${metric}${direction}`, { percent: plainPercent(change.ratio) })
}

interface MetricView {
  title: string
  tileLabel: string
  value: string
  change: Change | undefined
  /** The change as the tile shows it: workouts as a count, the rest as a share. */
  amount: number
  changeText: string
  pick: (bucket: ChartBucket) => number
  formatValue: (value: number) => string
}

function buildMetricViews(overview: ProgressOverview, unit: WeightUnit): Record<ChartMetric, MetricView> {
  const { summary, changes } = overview
  const compact = numberFormat({ notation: 'compact', maximumSignificantDigits: 3 })
  // Tonnes read shorter than thousands of kilos and match the all-time total; pounds stay pounds, shortened.
  const formatWeight = (kg: number) => (unit === 'kg' ? formatLifted(kg, unit) : `${compact.format(kgToDisplay(kg, unit))} ${unit}`)
  const percentOf = (change: Change | undefined) => (change ? Math.round(change.ratio * 100) : 0)
  return {
    workouts: {
      title: t('progress.stats.workouts'),
      tileLabel: t('progress.stats.workouts'),
      value: summary.workouts.toLocaleString(intlLocale()),
      change: changes.workouts,
      amount: changes.workouts?.difference ?? 0,
      changeText: numberFormat({ signDisplay: 'exceptZero' }).format(changes.workouts?.difference ?? 0),
      pick: (bucket) => bucket.workouts,
      formatValue: String,
    },
    volume: {
      title: t('progress.stats.volumeLifted'),
      tileLabel: t('progress.stats.volume'),
      value: formatWeight(summary.volumeKg),
      change: changes.volumeKg,
      amount: percentOf(changes.volumeKg),
      changeText: signedPercent(changes.volumeKg?.ratio ?? 0),
      pick: (bucket) => bucket.volumeKg,
      formatValue: formatWeight,
    },
    time: {
      title: t('progress.stats.timeTraining'),
      tileLabel: t('progress.stats.time'),
      value: formatTrainingTime(summary.minutes >= WHOLE_HOURS_FROM_MINUTES ? Math.round(summary.minutes / 60) * 60 : summary.minutes),
      change: changes.minutes,
      amount: percentOf(changes.minutes),
      changeText: signedPercent(changes.minutes?.ratio ?? 0),
      pick: (bucket) => bucket.minutes,
      formatValue: formatTrainingTime,
    },
  }
}

/** The period in three numbers, each with its change. Tapping one puts it on the chart below. */
function PeriodCard({ overview, unit, weeklyGoal }: { overview: ProgressOverview; unit: WeightUnit; weeklyGoal: number }) {
  const [metric, setMetric] = useState<ChartMetric>('workouts')
  const views = buildMetricViews(overview, unit)
  const view = views[metric]
  const { bucket } = overview.period
  const labelFormat = dateFormat(BUCKET_LABEL[bucket])
  const bars = overview.buckets.map((entry) => ({
    key: String(entry.start),
    label: labelFormat.format(entry.start),
    value: view.pick(entry),
    isMuted: !entry.isInPeriod,
  }))
  const chartTitle = t(`progress.stats.perBucket.${bucket}`, { metric: view.title })
  const hasChart = bars.length >= 2 && bars.some((bar) => bar.value > 0)
  const goal = metric === 'workouts' && bucket === 'week' ? { value: weeklyGoal, label: t('progress.chart.goal', { count: weeklyGoal }) } : undefined
  return (
    <section aria-label={chartTitle} className="flex flex-col gap-2 rounded-2xl bg-card p-1.5 min-[360px]:p-2">
      <div role="group" aria-label={t('progress.stats.chartMetric')} className="grid grid-cols-3 gap-1">
        {CHART_METRICS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === metric}
            onClick={() => setMetric(option)}
            className={cn('flex min-h-11 min-w-0 flex-col items-start rounded-xl px-1.5 py-1.5 text-left min-[360px]:px-2', option === metric && 'bg-secondary ring-1 ring-primary/60 ring-inset')}
          >
            <span className="max-w-full truncate text-xs text-muted-foreground">{views[option].tileLabel}</span>
            <span className="max-w-full truncate font-display text-base font-bold leading-tight tabular-nums min-[360px]:text-xl">{views[option].value}</span>
            {views[option].change && <ChangeBadge amount={views[option].amount} text={views[option].changeText} className="text-xs font-semibold" />}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1 px-2 pb-2">
        <h3 className="text-sm font-medium">{view.change ? describeChange(metric, view.change) : chartTitle}</h3>
        {hasChart ? (
          <BarChart key={`${metric}-${bucket}`} bars={bars} label={chartTitle} formatValue={view.formatValue} goal={goal} height={CHART_HEIGHT} />
        ) : (
          <p className="text-sm text-muted-foreground">{t(overview.summary.workouts === 0 ? 'progress.stats.noWorkoutsInRange' : 'progress.stats.chartSoon')}</p>
        )}
        {metric === 'time' && overview.summary.workouts > 0 && (
          <p className="text-sm text-muted-foreground">
            {t('progress.stats.averageWorkout')}: {t('progress.units.minutes', { count: overview.summary.averageMinutes })}
          </p>
        )}
      </div>
    </section>
  )
}

/** Too few workouts to compare: say what is coming and offer the next step instead of an empty chart. */
function EarlyNote({ count }: { count: number }) {
  return (
    <Card className="items-start gap-3">
      <p className="font-medium">{t('progress.early.title', { count })}</p>
      <p className="text-sm text-muted-foreground">{t('progress.early.body', { count: MIN_WORKOUTS_FOR_TRENDS })}</p>
      <StartOrResumeLink />
    </Card>
  )
}

function LiftsCard({ lifts, unit }: { lifts: ProgressOverview['lifts']; unit: WeightUnit }) {
  const title = t(lifts.isPinned ? 'progress.lifts.pinnedTitle' : 'progress.lifts.mostTrainedTitle')
  return (
    <Card className="gap-1" label={title}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        <Link to="/progress?tab=exercises" replace className="-my-2 flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
          {t('progress.lifts.choose')}
        </Link>
      </div>
      {lifts.trends.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('progress.lifts.empty')}</p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-border">
            {lifts.trends.map((trend) => (
              <li key={trend.exercise.id} className="flex">
                <LiftTrendRow trend={trend} unit={unit} />
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{t('progress.lifts.subtitle')}</p>
        </>
      )}
    </Card>
  )
}

/** The newest records set in the period, with the way to all of them. */
function PeriodRecords({ profile, from, unit }: { profile: XpProfile; from: number; unit: WeightUnit }) {
  const records = profile.workouts
    .filter((workout) => workout.startedAt >= from)
    .flatMap((workout) => workout.records.map((record) => ({ ...record, workout })))
    .reverse()
  if (records.length === 0) return null
  return (
    <Card label={t('progress.records.inPeriod')}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Trophy aria-hidden="true" className="size-4 text-primary" />
          {t('progress.records.inPeriod')}
        </h2>
        <span className="font-display text-xl font-bold tabular-nums">{records.length.toLocaleString(intlLocale())}</span>
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {records.slice(0, RECORDS_SHOWN).map((record) => (
          <li key={`${record.workout.sessionId}-${record.exercise.id}`}>
            <Link to={`/history/${record.workout.sessionId}`} className="flex min-h-12 items-center gap-3 py-1">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{record.exercise.name}</span>
                <span className="text-xs text-muted-foreground">{formatSessionDay(record.workout.startedAt)}</span>
              </span>
              <span className="shrink-0 font-display font-bold tabular-nums">{formatPrevious(record.bestSet, record.exercise.setType, unit)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/profile/records" className="-mb-2 flex min-h-11 items-center gap-1 text-sm font-semibold">
        {t('progress.records.seeAll')}
        <ChevronRight aria-hidden="true" className="size-4" />
      </Link>
    </Card>
  )
}

function AllTimeTotals({ profile, unit }: { profile: XpProfile; unit: WeightUnit }) {
  const tiles = [
    { to: '/profile/lifted', value: formatLifted(profile.stats.volumeKg, unit), label: t('progress.totals.liftedAllTime') },
    { to: '/profile/records', value: profile.stats.records.toLocaleString(intlLocale()), label: t('progress.totals.records') },
  ]
  return (
    <section aria-label={t('progress.totals.label')} className="grid grid-cols-2 gap-2">
      {tiles.map((tile) => (
        <Link key={tile.to} to={tile.to} className="flex min-w-0 flex-col rounded-2xl bg-card p-3 hover:bg-secondary">
          <span className="truncate font-display text-2xl font-bold">{tile.value}</span>
          <span className="text-xs text-muted-foreground">{tile.label}{'\u00A0'}›</span>
        </Link>
      ))}
    </section>
  )
}

interface OverviewPanelProps {
  history: ProgressHistory
  range: StatsRange
  onRangeChange: (range: StatsRange) => void
}

/** Progress › Overview: this week first, then the chosen period against the one before, then lifts, muscles, records and totals. */
export function OverviewPanel({ history, range, onRangeChange }: OverviewPanelProps) {
  const overview = useMemo(() => buildOverview(history, range), [history, range])
  const profile = useXpProfile()
  const { unit } = history
  const isEarly = overview.totalWorkouts < MIN_WORKOUTS_FOR_TRENDS
  return (
    <>
      <WeekCard done={overview.thisWeekWorkouts} goal={history.weeklyGoal} streak={profile?.currentWeekStreak} hasShortWorkout={overview.thisWeekShortWorkouts > 0} />
      {isEarly ? (
        <EarlyNote count={overview.totalWorkouts} />
      ) : (
        <>
          <RangePicker range={range} onChange={onRangeChange} period={overview.period} />
          <PeriodCard overview={overview} unit={unit} weeklyGoal={history.weeklyGoal} />
        </>
      )}
      {overview.muscles.length > 0 && <MuscleBalance counts={overview.muscles} isAverage={range !== '1w'} />}
      {profile && !isEarly && <PeriodRecords profile={profile} from={overview.period.from} unit={unit} />}
      {!isEarly && (
        <Card>
          <h2 className="font-semibold">{t('progress.stats.consistency')}</h2>
          <ConsistencyGrid trainedDays={overview.trainedDays} now={overview.period.to} isStreakShown={false} />
        </Card>
      )}
      {profile && <AllTimeTotals profile={profile} unit={unit} />}
      {/* Single lifts come last: this page is about training as a whole, each lift has its own tab and page. */}
      <LiftsCard lifts={overview.lifts} unit={unit} />
    </>
  )
}
