import { useLiveQuery } from 'dexie-react-hooks'
import { formatTrainingTime } from '@/lib/format-totals'
import { useState, type ReactNode } from 'react'
import { db } from '@/db/db'
import type { Exercise, MuscleGroup } from '@/db/types'
import { formatMuscleLabel } from '@/exercises/muscles'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { intlLocale, t } from '@/i18n/translate'
import { listFinishedSessions } from '@/session/session-repo'
import { getSetting } from '@/settings/settings-repo'
import { BarChart } from './BarChart'
import { ConsistencyGrid } from './ConsistencyGrid'
import { LineChart } from './LineChart'
import { buildProgressSeries, listTrainedExercises, loadExerciseHistory } from './progress-data'
import { getPinnedLiftIds } from './pinned-lifts'
import {
  buildBuckets,
  countSetsByGroup,
  localDayKey,
  rangeStart,
  STATS_RANGES,
  statsRangeLabel,
  summarize,
  type StatsBucket,
  type StatsRange,
} from './stats'
import { dateFormat, numberFormat } from './intl-cache'

const TOP_LIFT_COUNT = 3

function isChartableLift(exercise: Exercise | undefined): exercise is Exercise {
  return exercise?.setType === 'weight_reps' && !exercise.isAssisted
}

async function loadLiftSeries(exercises: Exercise[], from: number) {
  return Promise.all(
    exercises.map(async (exercise) => {
      const points = buildProgressSeries(await loadExerciseHistory(db, exercise.id), 'estimatedOneRepMax')
      return { exercise, points: points.filter((point) => point.date >= from) }
    }),
  )
}

/** Pinned lifts in pin order; without pins, the three lifts with the most data in range. */
async function loadLifts(from: number) {
  const pinnedIds = await getPinnedLiftIds(db)
  if (pinnedIds.length > 0) {
    const pinned = (await db.exercises.bulkGet(pinnedIds)).filter(isChartableLift)
    return { isPinned: true, lifts: await loadLiftSeries(pinned, from) }
  }
  const trained = await listTrainedExercises(db)
  const exercises = (await db.exercises.bulkGet(trained.map((entry) => entry.exerciseId))).filter(isChartableLift)
  const lifts = (await loadLiftSeries(exercises, from)).filter((lift) => lift.points.length >= 2)
  return { isPinned: false, lifts: lifts.sort((a, b) => b.points.length - a.points.length).slice(0, TOP_LIFT_COUNT) }
}

async function loadStats(range: StatsRange) {
  const now = Date.now()
  const sessions = await listFinishedSessions(db)
  const earliest = Math.min(now, ...sessions.map((summary) => summary.session.startedAt))
  const from = rangeStart(range, now, earliest)
  const inRange = sessions.filter((summary) => summary.session.startedAt >= from)
  const sessionIds = new Set(inRange.map((summary) => summary.session.id))
  // One read of the whole table, filtered in memory: a Dexie filter() walks it row by row, far slower on a long history.
  const sets = (await db.sets.toArray()).filter((set) => sessionIds.has(set.sessionId))
  const exercises = await db.exercises.bulkGet([...new Set(sets.map((set) => set.exerciseId))])
  return {
    now,
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    buckets: buildBuckets(inRange, from, now),
    groups: countSetsByGroup(sets, new Map(exercises.flatMap((exercise) => (exercise ? [[exercise.id, exercise] as const] : [])))),
    trainedDays: new Set(sessions.map((summary) => localDayKey(summary.session.startedAt))),
    lifts: await loadLifts(from),
    hasAnyWorkout: sessions.length > 0,
  }
}

function toBars(buckets: StatsBucket[], pick: (bucket: StatsBucket) => number) {
  const isMonthly = buckets.length > 1 && buckets[1].start - buckets[0].start > 8 * 86_400_000
  const format = dateFormat(isMonthly ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' })
  return buckets.map((bucket) => ({ key: String(bucket.start), label: format.format(bucket.start), value: pick(bucket) }))
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col rounded-xl bg-card p-3">
      <span className="text-xs uppercase text-muted-foreground">{label}</span>
      <span className="font-display text-xl font-bold tabular-nums min-[360px]:text-2xl">{value}</span>
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function RangePicker({ range, onChange }: { range: StatsRange; onChange: (range: StatsRange) => void }) {
  return (
    <div role="group" aria-label={t('progress.stats.rangeLabel')} className="flex gap-1 rounded-full bg-muted p-1">
      {STATS_RANGES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === range}
          onClick={() => onChange(option)}
          className={cn('min-h-11 flex-auto whitespace-nowrap rounded-full px-2 text-sm font-medium', option === range ? 'bg-primary/15 font-semibold text-foreground ring-1 ring-primary/60 ring-inset' : 'text-muted-foreground')}
        >
          {statsRangeLabel(option)}
        </button>
      ))}
    </div>
  )
}

const CHART_METRICS = ['workouts', 'volume', 'time'] as const
type ChartMetric = (typeof CHART_METRICS)[number]

interface TrainingChartProps {
  buckets: StatsBucket[]
  formatWeight: (kg: number) => string
  formatMinutes: (minutes: number) => string
}

/** One bar chart for the range, switched between workouts, volume and time, so the lift charts stay close to the top. */
function TrainingChart({ buckets, formatWeight, formatMinutes }: TrainingChartProps) {
  const [metric, setMetric] = useState<ChartMetric>('workouts')
  const views = {
    workouts: { title: t('progress.stats.workouts'), pick: (bucket: StatsBucket) => bucket.workouts, formatValue: String },
    volume: { title: t('progress.stats.volumeLifted'), pick: (bucket: StatsBucket) => bucket.volumeKg, formatValue: formatWeight },
    time: { title: t('progress.stats.timeTraining'), pick: (bucket: StatsBucket) => bucket.minutes, formatValue: formatMinutes },
  }
  const view = views[metric]
  return (
    <section aria-label={view.title} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
      <div role="group" aria-label={t('progress.stats.chartMetric')} className="flex gap-1.5">
        {CHART_METRICS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === metric}
            onClick={() => setMetric(option)}
            className={cn(
              'min-h-11 flex-1 rounded-full border px-2 text-sm font-medium',
              option === metric ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground',
            )}
          >
            {t(`progress.stats.${option}`)}
          </button>
        ))}
      </div>
      <h3 className="sr-only">{view.title}</h3>
      <BarChart key={metric} bars={toBars(buckets, view.pick)} label={view.title} formatValue={view.formatValue} />
    </section>
  )
}

function GroupBars({ groups }: { groups: { group: MuscleGroup; sets: number }[] }) {
  const max = Math.max(1, ...groups.map((entry) => entry.sets))
  return (
    <ul className="flex flex-col gap-2">
      {groups.map(({ group, sets }) => (
        <li key={group} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-sm">
          <span>{formatMuscleLabel(group)}</span>
          <span className="h-2 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(sets / max) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums text-muted-foreground">{sets}</span>
        </li>
      ))}
    </ul>
  )
}

export function StatsSection() {
  const [range, setRange] = useState<StatsRange>('3m')
  const stats = useLiveQuery(() => loadStats(range), [range])
  if (stats === undefined) return null
  if (!stats.hasAnyWorkout) return <p className="text-muted-foreground">{t('progress.stats.empty')}</p>
  const { unit } = stats
  const summary = summarize(stats.buckets)
  const compact = numberFormat({ notation: 'compact', maximumFractionDigits: 1 })
  const formatWeight = (kg: number) => `${compact.format(kgToDisplay(kg, unit))} ${unit}`
  const formatLift = (point: number) => `${Math.round(kgToDisplay(point, unit))} ${unit}`
  const formatMinutes = (minutes: number) => t('progress.units.minutes', { count: minutes })

  return (
    <div className="flex flex-col gap-3">
      <RangePicker range={range} onChange={setRange} />
      <div className="grid grid-cols-2 gap-2">
        <StatTile label={t('progress.stats.workouts')} value={summary.workouts.toLocaleString(intlLocale())} />
        <StatTile label={t('progress.stats.volume')} value={formatWeight(summary.volumeKg)} />
        <StatTile label={t('progress.stats.time')} value={formatTrainingTime(summary.minutes)} />
        <StatTile label={t('progress.stats.averageWorkout')} value={formatMinutes(summary.averageMinutes)} />
      </div>
      <TrainingChart buckets={stats.buckets} formatWeight={formatWeight} formatMinutes={formatMinutes} />
      {stats.lifts.lifts.map(({ exercise, points }) => (
        <ChartCard key={exercise.id} title={t('progress.stats.liftTitle', { name: exercise.name })}>
          {points.length >= 2 ? (
            <LineChart points={points} label={t('progress.stats.liftLabel', { name: exercise.name })} formatValue={formatLift} />
          ) : (
            <p className="text-sm text-muted-foreground">{t('progress.stats.notEnoughWorkouts')}</p>
          )}
        </ChartCard>
      ))}
      <p className="text-sm text-muted-foreground">
        {t(stats.lifts.isPinned ? 'progress.stats.showingPinned' : 'progress.stats.showingMostTrained')}
      </p>
      {stats.groups.length > 0 && (
        <ChartCard title={t('progress.stats.setsPerGroup')}>
          <GroupBars groups={stats.groups} />
        </ChartCard>
      )}
      <ChartCard title={t('progress.stats.consistency')}>
        <ConsistencyGrid trainedDays={stats.trainedDays} now={stats.now} />
      </ChartCard>
    </div>
  )
}
