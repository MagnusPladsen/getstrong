import { useLiveQuery } from 'dexie-react-hooks'
import { Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { formatSessionDay } from '@/history/format-session'
import type { WeightUnit } from '@/lib/units'
import { formatPrevious } from '@/session/prefill'
import { getSetting } from '@/settings/settings-repo'
import { useXpProfile } from '@/xp/load-xp'
import { XP } from '@/xp/xp-engine'
import { TIER_INFO } from '@/xp/achievements'
import { DetailPage } from './xp-parts'

const RECORD_COLORS = TIER_INFO.legendary

export default function RecordsPage() {
  const profile = useXpProfile()
  const unit = useLiveQuery(() => getSetting<WeightUnit>(db, 'unit', 'kg'), [])
  if (!profile || !unit) return <DetailPage title={t('profile.records.title')} backLabel={t('profile.records.back')} backTo="/progress">{null}</DetailPage>
  const records = [...profile.workouts]
    .reverse()
    .flatMap((workout) => workout.records.map((record) => ({ ...record, workout })))
  return (
    <DetailPage title={t('profile.records.title')} backLabel={t('profile.records.back')} backTo="/progress">
      <p className="text-muted-foreground">
        {t('profile.records.summary', { count: profile.stats.records, xp: XP.record })}
      </p>
      {records.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">
          {t('profile.records.empty')}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {records.map((record) => (
            <li key={`${record.workout.sessionId}-${record.exercise.id}`}>
              <Link to={`/history/${record.workout.sessionId}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-card px-4 py-2 hover:bg-secondary">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl" style={{ background: RECORD_COLORS.ink, color: RECORD_COLORS.fill }}>
                  <Trophy aria-hidden="true" className="size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{record.exercise.name}</span>
                  <span className="text-xs text-muted-foreground">{formatSessionDay(record.workout.startedAt)}</span>
                </span>
                <span className="font-display font-bold">{formatPrevious(record.bestSet, record.exercise.setType, unit)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DetailPage>
  )
}
