import { useLiveQuery } from 'dexie-react-hooks'
import { Beef, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { listJournalEntries } from '@/journal/journal-repo'
import { useToday } from '@/lib/use-today'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { dailyProteinTarget, totalProtein, type ProteinTarget } from './protein'

async function loadProteinToday(today: string) {
  const target = await getSetting<ProteinTarget | null>(db, 'proteinTarget', null)
  const entries = await listJournalEntries(db)
  return {
    targetGrams: target ? dailyProteinTarget(target, entries) : undefined,
    eatenGrams: totalProtein(entries.find((entry) => entry.date === today)?.foods),
  }
}

interface ProteinTodayCardProps {
  /** The journal has its own Log food button; Progress › Body & food has its own Protein calculator button. */
  placement: 'journal' | 'body'
}

/** Today's protein against the daily target, with a shortcut to log food. */
export function ProteinTodayCard({ placement }: ProteinTodayCardProps) {
  const today = useToday()
  const data = useLiveQuery(() => loadProteinToday(today), [today])
  if (data === undefined) return null
  const { targetGrams, eatenGrams } = data
  const percent = targetGrams ? Math.min(100, Math.round((eatenGrams / targetGrams) * 100)) : 0

  return (
    <section aria-label={t('nutrition.today.title')} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Beef aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="flex min-w-32 flex-1 flex-col">
          <span className="font-medium">{t('nutrition.today.title')}</span>
          <span className="text-sm text-muted-foreground">
            {targetGrams === undefined
              ? t('nutrition.today.logged', { grams: eatenGrams })
              : t('nutrition.today.ofTarget', { eaten: eatenGrams, target: targetGrams })}
          </span>
        </span>
        {placement !== 'journal' && (
          <Link
            to={`/journal/${today}/food`}
            className="flex min-h-11 items-center gap-1 rounded-xl border border-primary px-3 text-sm font-semibold text-primary"
          >
            <Plus aria-hidden="true" className="size-4" />
            {t('nutrition.today.logFood')}
          </Link>
        )}
      </div>
      {targetGrams !== undefined && (
        <div
          role="progressbar"
          aria-label={t('nutrition.today.progressLabel')}
          aria-valuemin={0}
          aria-valuemax={targetGrams}
          aria-valuenow={eatenGrams}
          className="h-2 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
      )}
      <div className="-mb-2 flex flex-col border-t border-border pt-1">
        {targetGrams === undefined && placement === 'journal' && (
          <Link to="/protein" className="flex min-h-11 items-center text-sm font-semibold text-primary">
            {t('nutrition.today.calculateTarget')}
          </Link>
        )}
        <Link to="/protein/history" className="flex min-h-11 items-center text-sm font-semibold text-primary">
          {t('nutrition.today.weeklyHistory')}
        </Link>
      </div>
    </section>
  )
}
