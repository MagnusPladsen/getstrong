import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { formatJournalDay, summarizeJournalEntry } from './format-journal'
import { useToday } from '@/lib/use-today'
import { listJournalEntries } from './journal-repo'
import { BackButton } from '@/components/BackButton'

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

  const hasToday = journal.entries.some((entry) => entry.date === today)

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Journal</h1>
      <Link
        to={`/journal/${today}`}
        className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
      >
        {hasToday ? "Edit today's entry" : "Write today's entry"}
      </Link>
      {journal.entries.length === 0 ? (
        <p className="text-muted-foreground">
          Track mood, energy, sleep and bodyweight to see how they line up with your training.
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
