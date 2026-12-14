import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { BarChart } from '@/progress/BarChart'
import { getSetting } from '@/settings/settings-repo'
import { loadXpInput } from '@/xp/load-xp'
import { buildMonthlyVolume, topExercisesByVolume } from './lifted-stats'
import { formatLifted } from './xp-format'
import { DetailPage } from './xp-parts'

const MONTHS = 6
const TOP_EXERCISES = 5

/** Everyday objects to put a total in perspective, heaviest first. */
const COMPARISONS = [
  { kg: 100_000, label: 'a blue whale' },
  { kg: 18_000, label: 'a bus' },
  { kg: 6_000, label: 'an elephant' },
  { kg: 1_500, label: 'a car' },
  { kg: 500, label: 'a grand piano' },
]

function comparisonText(volumeKg: number): string | undefined {
  const match = COMPARISONS.find((comparison) => volumeKg >= comparison.kg)
  if (!match) return undefined
  const times = volumeKg / match.kg
  return `About the weight of ${times < 1.5 ? match.label : `${Math.round(times).toLocaleString('en-US')} × ${match.label}`}`
}

export default function LiftedPage() {
  const data = useLiveQuery(async () => {
    const now = Date.now()
    const input = await loadXpInput(db, now)
    return {
      unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
      months: buildMonthlyVolume(input.workouts, MONTHS, now),
      top: topExercisesByVolume(input.workouts, TOP_EXERCISES),
      totalKg: topExercisesByVolume(input.workouts, Number.POSITIVE_INFINITY).reduce((sum, entry) => sum + entry.volumeKg, 0),
    }
  }, [])
  if (!data) return null
  const { unit, months, top, totalKg } = data
  const monthFormat = new Intl.DateTimeFormat('en', { month: 'short' })
  const comparison = comparisonText(totalKg)
  return (
    <DetailPage title="Lifted" backLabel="Progress" backTo="/progress">
      <div>
        <p className="font-display text-5xl font-bold leading-none">{formatLifted(totalKg, unit)}</p>
        {comparison && <p className="mt-2 text-muted-foreground">{comparison}</p>}
      </div>
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">Per month</h2>
        <BarChart
          bars={months.map((month) => ({ key: String(month.start), label: monthFormat.format(month.start), value: month.volumeKg }))}
          label="Volume per month"
          formatValue={(value) => formatLifted(value, unit)}
        />
      </section>
      <section className="flex flex-col gap-3 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">Most volume</h2>
        {top.length === 0 ? (
          <p className="text-sm text-muted-foreground">Log weighted sets to see where your volume comes from.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {top.map((entry) => (
              <li key={entry.exerciseId} className="flex items-center gap-3 text-sm">
                <span className="w-32 truncate">{entry.name}</span>
                <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round((entry.volumeKg / top[0].volumeKg) * 100)}%` }} />
                </span>
                <span className="w-16 text-right font-bold">{formatLifted(entry.volumeKg, unit)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DetailPage>
  )
}
