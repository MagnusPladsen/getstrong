import { useMemo, useState } from 'react'
import type { Messages } from '@/i18n/messages/en'
import { t } from '@/i18n/translate'
import { useWeightUnit } from '@/lib/use-weight-unit'
import { BarChart } from '@/progress/BarChart'
import { useXpData } from '@/xp/load-xp'
import { buildMonthlyVolume, topExercisesByVolume } from './lifted-stats'
import { formatLifted } from './xp-format'
import { DetailPage } from './xp-parts'
import { dateFormat } from '@/progress/intl-cache'

const MONTHS = 6
const TOP_EXERCISES = 5

type ThingKey = keyof Messages['profile']['lifted']['things']

/** Everyday objects to put a total in perspective, heaviest first. */
const COMPARISONS: { kg: number; thing: ThingKey }[] = [
  { kg: 100_000, thing: 'blueWhale' },
  { kg: 18_000, thing: 'bus' },
  { kg: 6_000, thing: 'elephant' },
  { kg: 1_500, thing: 'car' },
  { kg: 500, thing: 'grandPiano' },
]

function comparisonText(volumeKg: number): string | undefined {
  const match = COMPARISONS.find((comparison) => volumeKg >= comparison.kg)
  if (!match) return undefined
  const times = volumeKg / match.kg
  const thing = t(`profile.lifted.things.${match.thing}`)
  return times < 1.5 ? t('profile.lifted.aboutOne', { thing }) : t('profile.lifted.aboutMany', { times: Math.round(times), thing })
}

export default function LiftedPage() {
  const workouts = useXpData()?.workouts
  const unit = useWeightUnit()
  const [now] = useState(() => Date.now())
  const stats = useMemo(() => {
    if (!workouts) return undefined
    return {
      months: buildMonthlyVolume(workouts, MONTHS, now),
      top: topExercisesByVolume(workouts, TOP_EXERCISES),
      totalKg: topExercisesByVolume(workouts, Number.POSITIVE_INFINITY).reduce((sum, entry) => sum + entry.volumeKg, 0),
    }
  }, [workouts, now])
  // The title and back link show at once; the numbers follow when the workouts have loaded.
  if (!stats) return <DetailPage title={t('profile.lifted.title')} backLabel={t('profile.lifted.back')} backTo="/progress">{null}</DetailPage>
  const { months, top, totalKg } = stats
  const monthFormat = dateFormat({ month: 'short' })
  const comparison = comparisonText(totalKg)
  return (
    <DetailPage title={t('profile.lifted.title')} backLabel={t('profile.lifted.back')} backTo="/progress">
      <div>
        <p className="font-display text-5xl font-bold leading-none">{formatLifted(totalKg, unit)}</p>
        {comparison && <p className="mt-2 text-muted-foreground">{comparison}</p>}
      </div>
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">{t('profile.lifted.perMonth')}</h2>
        <BarChart
          bars={months.map((month) => ({ key: String(month.start), label: monthFormat.format(month.start), value: month.volumeKg }))}
          label={t('profile.lifted.perMonthLabel')}
          formatValue={(value) => formatLifted(value, unit)}
        />
      </section>
      <section className="flex flex-col gap-3 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">{t('profile.lifted.mostVolume')}</h2>
        {top.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('profile.lifted.emptyTop')}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {top.map((entry) => (
              <li key={entry.exerciseId} className="flex flex-col gap-1.5 text-sm">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">{entry.name}</span>
                  <span className="shrink-0 font-bold">{formatLifted(entry.volumeKg, unit)}</span>
                </span>
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round((entry.volumeKg / top[0].volumeKg) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DetailPage>
  )
}
