import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { listJournalEntries } from '@/journal/journal-repo'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { LineChart } from './LineChart'
import { buildBodyweightSeries } from './personal-records'

async function loadBodyweight() {
  return {
    points: buildBodyweightSeries(await listJournalEntries(db)),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
  }
}

export function BodyweightSection() {
  const data = useLiveQuery(loadBodyweight, [])
  if (data === undefined) return null
  const { points, unit } = data
  const formatValue = (value: number) => `${kgToDisplay(value, unit)} ${unit}`

  return (
    <section aria-label="Bodyweight" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Bodyweight</h2>
      {points.length >= 2 ? (
        <LineChart points={points} label="Bodyweight" formatValue={formatValue} highLabel="High" />
      ) : (
        <p className="text-sm text-muted-foreground">
          {points.length === 1 ? `One weigh-in logged (${formatValue(points[0].value)}). ` : ''}
          Log your bodyweight in the{' '}
          <Link to="/journal" className="underline">
            journal
          </Link>{' '}
          to see a trend here.
        </p>
      )}
    </section>
  )
}
