import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { formatLifted } from '@/profile/xp-format'
import { getSetting } from '@/settings/settings-repo'
import { useXpProfile } from '@/xp/load-xp'
import type { XpProfile } from '@/xp/xp-engine'
import { startOfWeek } from './weekly-muscle-sets'

const DAY_MS = 86_400_000
const CHART_WEEKS = 8

function weeklyBars(profile: XpProfile, now: number) {
  const thisWeek = startOfWeek(now)
  return Array.from({ length: CHART_WEEKS }, (_, index) => {
    const start = startOfWeek(thisWeek - (CHART_WEEKS - 1 - index) * 7 * DAY_MS + DAY_MS / 2)
    const end = start + 7 * DAY_MS
    const label = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(start)
    return { key: String(start), label, value: profile.countedStarts.filter((time) => time >= start && time < end).length }
  })
}

function WeekBars({ bars, goal }: { bars: { key: string; label: string; value: number }[]; goal: number }) {
  const max = Math.max(goal, ...bars.map((bar) => bar.value))
  const goalHeight = `${(goal / max) * 100}%`
  return (
    <span role="img" aria-label={`Workouts per week: ${bars.map((bar) => `${bar.label} ${bar.value}`).join(', ')}`} className="relative mt-2 flex h-14 items-end gap-1.5">
      <span aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-border" style={{ bottom: goalHeight }} />
      {bars.map((bar, index) => (
        <span
          key={bar.key}
          aria-hidden="true"
          className={cn('flex-1 rounded-t-md', index === bars.length - 1 ? 'bg-primary' : bar.value >= goal ? 'bg-primary/60' : 'bg-muted')}
          style={{ height: `${Math.max(6, (bar.value / max) * 100)}%` }}
        />
      ))}
    </span>
  )
}

function Totals({ profile, unit }: { profile: XpProfile; unit: WeightUnit }) {
  const tiles = [
    { to: '/profile/lifted', value: formatLifted(profile.stats.volumeKg, unit), label: 'Lifted all time' },
    { to: '/profile/records', value: profile.stats.records.toLocaleString('en-US'), label: 'Records', isAccent: true },
  ]
  return (
    <section aria-label="Totals" className="grid grid-cols-2 gap-2">
      {tiles.map((tile) => (
        <Link key={tile.to} to={tile.to} className="flex flex-col rounded-2xl bg-card p-3 hover:bg-secondary">
          <span className={cn('truncate font-display text-2xl font-bold', tile.isAccent && 'text-primary')}>{tile.value}</span>
          <span className="text-xs text-muted-foreground">{tile.label} ›</span>
        </Link>
      ))}
    </section>
  )
}

/** All-time totals and workouts per week, at the top of Progress › Overview. */
export function TrainingTotals() {
  const profile = useXpProfile()
  const unit = useLiveQuery(() => getSetting<WeightUnit>(db, 'unit', 'kg'), [])
  const [now] = useState(() => Date.now())
  if (!profile || !unit) return null
  return (
    <>
      <Totals profile={profile} unit={unit} />
      <section aria-label="Workouts per week" className="flex flex-col gap-1 rounded-2xl bg-card p-4">
        <span className="flex justify-between">
          <h2 className="font-semibold">Workouts per week</h2>
          <span className="text-sm text-muted-foreground">Last {CHART_WEEKS} weeks</span>
        </span>
        <WeekBars bars={weeklyBars(profile, now)} goal={profile.weeklyGoal} />
      </section>
    </>
  )
}
