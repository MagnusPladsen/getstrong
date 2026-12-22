import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { formatJournalDay } from '@/journal/format-journal'
import { useToday } from '@/lib/use-today'
import { weekStartKey } from '@/lib/weeks'
import { t } from '@/i18n/translate'
import { totalProtein } from './protein'
import { loadProteinData } from './protein-data'

const LINK_CLASS = 'flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-border px-3 text-sm font-medium'

interface ProteinStatusProps {
  date: string
  hasLogFoodLink?: boolean
}

function remainingText(eatenGrams: number, targetGrams: number): string {
  const remaining = targetGrams - eatenGrams
  return remaining > 0 ? t('nutrition.status.left', { grams: remaining }) : t('nutrition.status.reached')
}

/** Protein eaten on a day against the target, what is left, and links onward. */
export function ProteinStatus({ date, hasLogFoodLink = false }: ProteinStatusProps) {
  const today = useToday()
  const data = useLiveQuery(loadProteinData, [])
  if (data === undefined) return null
  const eatenGrams = totalProtein(data.entries.find((entry) => entry.date === date)?.foods)
  const { targetGrams } = data
  const dayLabel = date === today ? t('nutrition.status.today') : formatJournalDay(date)

  return (
    <section aria-label={t('nutrition.status.label')} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-sm text-muted-foreground">{dayLabel}</span>
          <span className="font-semibold">
            {targetGrams === undefined
              ? t('nutrition.status.logged', { grams: eatenGrams })
              : t('nutrition.status.ofTarget', { eaten: eatenGrams, target: targetGrams })}
          </span>
        </span>
        {targetGrams !== undefined && <span className="text-sm font-semibold text-primary">{remainingText(eatenGrams, targetGrams)}</span>}
      </div>
      {targetGrams !== undefined && (
        <div role="progressbar" aria-label={t('nutrition.status.progressLabel')} aria-valuemin={0} aria-valuemax={targetGrams} aria-valuenow={eatenGrams} className="h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.round((eatenGrams / targetGrams) * 100))}%` }} />
        </div>
      )}
      {targetGrams === undefined && !hasLogFoodLink && (
        <Link to="/protein" className="flex min-h-11 items-center justify-center rounded-xl border border-primary px-4 py-2 text-center text-sm font-semibold text-primary">
          {t('nutrition.status.setBodyweight')}
        </Link>
      )}
      <div className="flex gap-2">
        {hasLogFoodLink && (
          <Link to={`/journal/${date}/food`} className={LINK_CLASS}>
            <Plus aria-hidden="true" className="size-4" />
            {t('nutrition.status.logFood')}
          </Link>
        )}
        <Link to={`/protein/history?week=${weekStartKey(date)}`} className={LINK_CLASS}>
          <CalendarDays aria-hidden="true" className="size-4" />
          {t('nutrition.status.weeklyHistory')}
        </Link>
      </div>
    </section>
  )
}
