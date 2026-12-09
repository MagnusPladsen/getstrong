import { useLiveQuery } from 'dexie-react-hooks'
import { Beef, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { listJournalEntries } from '@/journal/journal-repo'
import { useToday } from '@/lib/use-today'
import { getSetting } from '@/settings/settings-repo'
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
  /** Home shows the card only once a target is set; the journal has its own Log food button. */
  placement: 'home' | 'journal' | 'body'
}

/** Today's protein against the daily target, with a shortcut to log food. */
export function ProteinTodayCard({ placement }: ProteinTodayCardProps) {
  const today = useToday()
  const data = useLiveQuery(() => loadProteinToday(today), [today])
  if (data === undefined) return null
  const { targetGrams, eatenGrams } = data
  if (targetGrams === undefined && placement === 'home') return null
  const percent = targetGrams ? Math.min(100, Math.round((eatenGrams / targetGrams) * 100)) : 0

  return (
    <section aria-label="Protein today" className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <div className="flex items-center gap-3">
        <Beef aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="flex flex-1 flex-col">
          <span className="font-medium">Protein today</span>
          <span className="text-sm text-muted-foreground">
            {targetGrams === undefined ? `${eatenGrams} g logged` : `${eatenGrams} of ${targetGrams} g`}
          </span>
        </span>
        {placement !== 'journal' && (
          <Link
            to={`/journal/${today}/food`}
            className="flex min-h-11 items-center gap-1 rounded-xl border border-primary px-3 text-sm font-semibold text-primary"
          >
            <Plus aria-hidden="true" className="size-4" />
            Log food
          </Link>
        )}
      </div>
      {targetGrams === undefined ? (
        <Link to="/protein" className="flex min-h-11 items-center text-sm font-semibold text-primary">
          Calculate your daily protein target ›
        </Link>
      ) : (
        <div
          role="progressbar"
          aria-label="Protein eaten today"
          aria-valuemin={0}
          aria-valuemax={targetGrams}
          aria-valuenow={eatenGrams}
          className="h-2 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
      )}
      {placement !== 'home' && (
        <Link to="/protein/history" className="flex min-h-11 items-center text-sm font-semibold text-primary">
          Weekly protein history ›
        </Link>
      )}
    </section>
  )
}
