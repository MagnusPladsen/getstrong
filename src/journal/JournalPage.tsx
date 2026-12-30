import { useLiveQuery } from 'dexie-react-hooks'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { ChevronRight, NotebookPen, Utensils } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { formatJournalDay, hasNoteContent, summarizeJournalEntry } from './format-journal'
import { useToday } from '@/lib/use-today'
import { deleteJournalEntry, listJournalEntries, restoreJournalEntry } from './journal-repo'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { useSwipePaging } from '@/gestures/use-swipe-paging'
import { showToast } from '@/lib/toast'
import { BackButton } from '@/components/BackButton'
import { FoodLogList } from '@/nutrition/FoodLogList'
import { ProteinTodayCard } from '@/nutrition/ProteinTodayCard'
import { WeekSelector } from '@/components/WeekSelector'
import { isDateKey } from './journal-repo'
import { shiftWeek, weekStartKey } from '@/lib/weeks'
import type { JournalEntry } from '@/db/types'

async function loadJournal() {
  return {
    entries: await listJournalEntries(db),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
  }
}

/** Deletes a day at once and offers Undo, which puts back the note and its food logs. */
async function deleteWithUndo(entry: JournalEntry): Promise<void> {
  await deleteJournalEntry(db, entry.date)
  showToast({
    message: t('journal.page.entryDeleted'),
    action: { label: t('common.undo'), onSelect: () => void restoreJournalEntry(db, entry) },
  })
}

function JournalHistory({ entries, unit, today }: { entries: JournalEntry[]; unit: WeightUnit; today: string }) {
  const [params, setParams] = useSearchParams()
  const latestWeekStart = weekStartKey(today)
  const requested = params.get('week') ?? ''
  const weekStart = isDateKey(requested) && requested <= latestWeekStart ? weekStartKey(requested) : latestWeekStart
  const oldest = entries.reduce((earliest, entry) => (entry.date < earliest ? entry.date : earliest), today)
  const weekEnd = shiftWeek(weekStart, 1)
  const weekEntries = entries.filter((entry) => entry.date >= weekStart && entry.date < weekEnd)
  // The rows are swiped left to delete, so the list itself only slides in when the week changes.
  const paging = useSwipePaging({ onPrevious: () => undefined, onNext: () => undefined, isDisabled: true })

  return (
    <section aria-labelledby="journal-history-heading" className="flex flex-col gap-3 overflow-x-clip">
      <h2 id="journal-history-heading" className="text-lg font-semibold">{t('journal.page.history')}</h2>
      <WeekSelector
        weekStart={weekStart}
        latestWeekStart={latestWeekStart}
        earliestWeekStart={weekStartKey(oldest)}
        onChange={(next, direction) => {
          setParams({ week: next }, { replace: true })
          paging.slideIn(direction)
        }}
      />
      <div ref={paging.ref}>
        {weekEntries.length === 0 ? (
          <p className="text-muted-foreground">{t('journal.page.nothingThisWeek')}</p>
        ) : (
          <ul className="flex flex-col">
            {weekEntries.map((entry) => (
              <SwipeToDelete key={entry.date} as="li" onDelete={() => deleteWithUndo(entry)} label={t('common.delete')} className="border-b border-border">
                <Link to={`/journal/${entry.date}`} className="flex min-h-14 items-center justify-between gap-3 bg-background py-2 active:bg-secondary">
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{formatJournalDay(entry.date)}</span>
                    <span className="truncate text-sm text-muted-foreground">{summarizeJournalEntry(entry, unit)}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                </Link>
              </SwipeToDelete>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default function JournalPage() {
  const journal = useLiveQuery(loadJournal, [])
  const today = useToday()
  if (journal === undefined) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
        <BackButton fallback="/progress?tab=body" label={t('progress.page.title')} />
        <h1 className="text-2xl font-bold">{t('journal.page.title')}</h1>
      </main>
    )
  }

  const todayEntry = journal.entries.find((entry) => entry.date === today)
  const hasTodayNote = todayEntry !== undefined && hasNoteContent(todayEntry)
  const actionClass = 'flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-semibold'

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/progress?tab=body" label={t('progress.page.title')} />
      <h1 className="text-2xl font-bold">{t('journal.page.title')}</h1>
      <div className="flex gap-2">
        <Link to={`/journal/${today}`} className={`${actionClass} bg-primary text-primary-foreground`}>
          <NotebookPen aria-hidden="true" className="size-5" />
          {t(hasTodayNote ? 'journal.page.editNote' : 'journal.page.newNote')}
        </Link>
        <Link to={`/journal/${today}/food`} className={`${actionClass} border border-border bg-card`}>
          <Utensils aria-hidden="true" className="size-5 text-primary" />
          {t('journal.page.logFood')}
        </Link>
      </div>
      <ProteinTodayCard placement="journal" />
      {todayEntry?.foods && (
        <section aria-label={t('journal.page.todaysFood')} className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{t('journal.page.todaysFood')}</h2>
          <FoodLogList date={today} foods={todayEntry.foods} />
        </section>
      )}
      {journal.entries.length === 0 ? (
        <p className="text-muted-foreground">
          {t('journal.page.empty')}
        </p>
      ) : (
        <JournalHistory entries={journal.entries} unit={journal.unit} today={today} />
      )}
      <ArticleTeaser slug="sleep-and-recovery" />
    </main>
  )
}
