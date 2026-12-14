import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { listJournalEntries } from '@/journal/journal-repo'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { intlLocale, t } from '@/i18n/translate'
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
  const formatValue = (value: number) => `${kgToDisplay(value, unit).toLocaleString(intlLocale())} ${unit}`
  const [beforeLink, afterLink] = t('progress.bodyweight.empty').split('{link}')

  return (
    <section aria-label={t('progress.bodyweight.title')} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{t('progress.bodyweight.title')}</h2>
      {points.length >= 2 ? (
        <LineChart points={points} label={t('progress.bodyweight.title')} formatValue={formatValue} highLabel={t('progress.chart.high')} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {points.length === 1 && `${t('progress.bodyweight.oneLogged', { value: formatValue(points[0].value) })} `}
          {beforeLink}
          <Link to="/journal" className="underline">
            {t('progress.bodyweight.emptyLink')}
          </Link>
          {afterLink}
        </p>
      )}
    </section>
  )
}
