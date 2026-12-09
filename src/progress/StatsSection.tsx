import { useLiveQuery } from 'dexie-react-hooks'
import { formatTrainingTime } from '@/lib/format-totals'
import { useState, type ReactNode } from 'react'
import { db } from '@/db/db'
import type { Exercise, MuscleGroup } from '@/db/types'
import { formatMuscleLabel } from '@/exercises/muscles'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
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
  STATS_RANGE_LABELS,
  STATS_RANGES,
  summarize,
  type StatsBucket,
  type StatsRange,
} from './stats'

const TOP_LIFT_COUNT = 3
const COMPACT = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })
const WEEK_LABEL = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const MONTH_LABEL = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' })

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
  const sets = await db.sets.filter((set) => sessionIds.has(set.sessionId)).toArray()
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
  const format = isMonthly ? MONTH_LABEL : WEEK_LABEL
  return buckets.map((bucket) => ({ key: String(bucket.start), label: format.format(bucket.start), value: pick(bucket) }))
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col rounded-xl bg-card p-3">
      <span className="text-xs uppercase text-muted-foreground">{label}</span>
      <span className="font-display text-2xl font-bold tabular-nums">{value}</span>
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
    <div role="group" aria-label="Time range" className="grid grid-cols-4 gap-1 rounded-full bg-muted p-1">
      {STATS_RANGES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === range}
          onClick={() => onChange(option)}
          className={cn('min-h-11 rounded-full text-sm font-medium', option === range ? 'bg-primary/15 text-primary' : 'text-muted-foreground')}
        >
          {STATS_RANGE_LABELS[option]}
        </button>
      ))}
    </div>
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
  if (!stats.hasAnyWorkout) return <p className="text-muted-foreground">Finish a workout to see your graphs here.</p>
  const { unit } = stats
  const summary = summarize(stats.buckets)
  const formatWeight = (kg: number) => `${COMPACT.format(kgToDisplay(kg, unit))} ${unit}`
  const formatLift = (point: number) => `${Math.round(kgToDisplay(point, unit))} ${unit}`

  return (
    <div className="flex flex-col gap-3">
      <RangePicker range={range} onChange={setRange} />
      <div className="grid grid-cols-2 gap-2">
        <StatTile label="Workouts" value={String(summary.workouts)} />
        <StatTile label="Volume" value={formatWeight(summary.volumeKg)} />
        <StatTile label="Time" value={formatTrainingTime(summary.minutes)} />
        <StatTile label="Avg workout" value={`${summary.averageMinutes} min`} />
      </div>
      <ChartCard title="Workouts">
        <BarChart bars={toBars(stats.buckets, (bucket) => bucket.workouts)} label="Workouts" formatValue={String} />
      </ChartCard>
      <ChartCard title="Volume lifted">
        <BarChart bars={toBars(stats.buckets, (bucket) => bucket.volumeKg)} label="Volume lifted" formatValue={formatWeight} />
      </ChartCard>
      <ChartCard title="Time training">
        <BarChart bars={toBars(stats.buckets, (bucket) => bucket.minutes)} label="Time training" formatValue={(minutes) => `${minutes} min`} />
      </ChartCard>
      {stats.lifts.lifts.map(({ exercise, points }) => (
        <ChartCard key={exercise.id} title={`${exercise.name} · est. 1RM`}>
          {points.length >= 2 ? (
            <LineChart points={points} label={`${exercise.name} estimated one rep max`} formatValue={formatLift} />
          ) : (
            <p className="text-sm text-muted-foreground">Not enough sessions in this range yet</p>
          )}
        </ChartCard>
      ))}
      <p className="text-sm text-muted-foreground">
        {stats.lifts.isPinned ? 'Showing your pinned lifts. ' : 'Showing the lifts you train most. '}
        Pin the lifts you care about from the Exercises tab.
      </p>
      {stats.groups.length > 0 && (
        <ChartCard title="Sets per muscle group">
          <GroupBars groups={stats.groups} />
        </ChartCard>
      )}
      <ChartCard title="Consistency">
        <ConsistencyGrid trainedDays={stats.trainedDays} now={stats.now} />
      </ChartCard>
    </div>
  )
}
