import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { WEIGHT_STEP } from '@/plates/plates'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { listExerciseSessions } from './progress-data'
import { bestOneRepMax, buildRepMaxTable } from './rep-max'
import { numberFormat } from './intl-cache'

function formatNumber(value: number): string {
  return numberFormat({ maximumFractionDigits: 2 }).format(value)
}

export function RepMaxSection({ exercise }: { exercise: Exercise }) {
  const data = useLiveQuery(
    async () => ({
      oneRepMaxKg: bestOneRepMax((await listExerciseSessions(db, exercise.id)).flatMap((session) => session.sets)),
      unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    }),
    [exercise.id],
  )
  if (exercise.setType !== 'weight_reps' || exercise.isAssisted) return null
  if (data === undefined || data.oneRepMaxKg <= 0) return null
  const rows = buildRepMaxTable(kgToDisplay(data.oneRepMaxKg, data.unit), WEIGHT_STEP[data.unit])

  return (
    <section aria-labelledby="rep-max-heading" className="flex flex-col gap-3">
      <div className="flex flex-col">
        <h2 id="rep-max-heading" className="text-lg font-semibold">{t('progress.repMax.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('progress.repMax.hint', { unit: data.unit })}</p>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {rows.map((row) => (
          <div key={row.reps} className="flex flex-col rounded-xl border border-border bg-card px-3 py-2">
            <dt className="text-xs uppercase text-muted-foreground">{t('progress.units.reps', { count: row.reps })}</dt>
            <dd className="font-display text-lg font-bold tabular-nums">{formatNumber(row.weight)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
