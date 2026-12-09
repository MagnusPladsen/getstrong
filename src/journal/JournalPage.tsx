import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, NotebookPen, Utensils } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { formatJournalDay, hasNoteContent, summarizeJournalEntry } from './format-journal'
import { useToday } from '@/lib/use-today'
import { listJournalEntries } from './journal-repo'
import { BackButton } from '@/components/BackButton'
import { FoodLogList } from '@/nutrition/FoodLogList'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'

async function loadJournal() {
  return {
    entries: await listJournalEntries(db),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
  }
}

export default function JournalPage() {
  const journal = useLiveQuery(loadJournal, [])
  const today = useToday()
  if (journal === undefined) return null

  const todayEntry = journal.entries.find((entry) => entry.date === today)
  const hasTodayNote = todayEntry !== undefined && hasNoteContent(todayEntry)
  const actionClass = 'flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-semibold'

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Journal</h1>
      <div className="flex gap-2">
        <Link to={`/journal/${today}`} className={`${actionClass} bg-primary text-primary-foreground`}>
          <NotebookPen aria-hidden="true" className="size-5" />
          {hasTodayNote ? 'Edit note' : 'Journal note'}
        </Link>
        <Link to={`/journal/${today}/food`} className={`${actionClass} border border-border bg-card`}>
          <Utensils aria-hidden="true" className="size-5 text-primary" />
          Log food
        </Link>
      </div>
      <ProteinTodayCard placement="journal" />
      {todayEntry?.foods && (
        <section aria-label="Today's food" className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Today’s food</h2>
          <FoodLogList date={today} foods={todayEntry.foods} />
        </section>
      )}
      {journal.entries.length === 0 ? (
        <p className="text-muted-foreground">
          Track mood, energy, sleep, bodyweight and what you eat to see how they line up with your training.
        </p>
      ) : (
        <ul className="flex flex-col">
          {journal.entries.map((entry) => (
            <li key={entry.date}>
              <Link
                to={`/journal/${entry.date}`}
                className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-2"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{formatJournalDay(entry.date)}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {summarizeJournalEntry(entry, journal.unit)}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
