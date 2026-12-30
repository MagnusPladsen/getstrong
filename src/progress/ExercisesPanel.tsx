import { ChevronRight, Pin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { formatSessionDay } from '@/history/format-session'
import { t } from '@/i18n/translate'
import { confirmAction } from '@/lib/confirm-action'
import { cn } from '@/lib/utils'
import { LiftTrendRow } from './LiftTrendRow'
import { MAX_PINNED_LIFTS, togglePinnedLift } from './pinned-lifts'
import { buildLiftSeries, isChartableLift, listTrained, pinnedLiftTrends, type ProgressHistory } from './progress-overview'
import { RangePicker } from './RangePicker'
import { periodFor, type StatsRange } from './stats'

/** A search field only earns its place once the list is longer than a screen. */
const MIN_EXERCISES_FOR_SEARCH = 9

function PinButton({ exerciseId, name, isPinned }: { exerciseId: string; name: string; isPinned: boolean }) {
  async function handleToggle() {
    const isDone = await togglePinnedLift(db, exerciseId)
    if (isDone) return
    await confirmAction({
      title: t('progress.exerciseList.pinLimitTitle', { count: MAX_PINNED_LIFTS }),
      message: t('progress.exerciseList.pinLimitMessage'),
      confirmLabel: t('progress.exerciseList.ok'),
      isDestructive: false,
    })
  }
  return (
    <button
      type="button"
      aria-pressed={isPinned}
      aria-label={t(isPinned ? 'progress.exerciseList.unpin' : 'progress.exerciseList.pin', { name })}
      onClick={() => void handleToggle()}
      className={cn('flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary', isPinned ? 'text-primary' : 'text-muted-foreground')}
    >
      <Pin aria-hidden="true" className="size-5" fill={isPinned ? 'currentColor' : 'none'} />
    </button>
  )
}

interface ExercisesPanelProps {
  history: ProgressHistory
  range: StatsRange
  onRangeChange: (range: StatsRange) => void
}

/** Progress › Exercises: pinned lifts first with how they moved, then every exercise you have logged. */
export function ExercisesPanel({ history, range, onRangeChange }: ExercisesPanelProps) {
  const [query, setQuery] = useState('')
  const { entries, pinned } = useMemo(() => {
    const period = periodFor(range, history.loadedAt, history.sessions[0]?.startedAt ?? history.loadedAt)
    return {
      entries: listTrained(history).flatMap((entry) => {
        const exercise = history.exerciseById.get(entry.exerciseId)
        return exercise ? [{ ...entry, exercise }] : []
      }),
      pinned: pinnedLiftTrends(history, buildLiftSeries(history), period.from),
    }
  }, [history, range])
  const needle = query.trim().toLocaleLowerCase()
  const shown = needle ? entries.filter((entry) => entry.exercise.name.toLocaleLowerCase().includes(needle)) : entries
  return (
    <>
      {pinned.length > 0 && <RangePicker range={range} onChange={onRangeChange} />}
      <section aria-labelledby="pinned-lifts-title" className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 id="pinned-lifts-title" className="font-semibold">{t('progress.exerciseList.pinnedTitle')}</h2>
        {pinned.length === 0 ? (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Pin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t('progress.exerciseList.pinnedHint', { count: MAX_PINNED_LIFTS })}
          </p>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-border">
              {pinned.map((trend) => (
                <li key={trend.exercise.id} className="-mr-2 flex items-center gap-1">
                  <LiftTrendRow trend={trend} unit={history.unit} />
                  <PinButton exerciseId={trend.exercise.id} name={trend.exercise.name} isPinned />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section aria-labelledby="all-exercises-title" className="flex flex-col gap-2">
        <h2 id="all-exercises-title" className="font-semibold">{t('progress.exerciseList.allTitle')}</h2>
        {entries.length >= MIN_EXERCISES_FOR_SEARCH && (
          <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3">
            <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t('progress.exerciseList.search')}
              placeholder={t('progress.exerciseList.search')}
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </label>
        )}
        {shown.length === 0 && <p className="text-sm text-muted-foreground">{t('progress.exerciseList.noMatch', { query: query.trim() })}</p>}
        <ul className="flex flex-col">
          {shown.map(({ exercise, sessionCount, lastDate }) => (
            <li key={exercise.id} className="flex items-center gap-1 border-b border-border">
              <Link to={`/exercises/${exercise.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2">
                <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{exercise.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {t('progress.exerciseList.summary', { count: sessionCount, date: formatSessionDay(lastDate) })}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              </Link>
              {isChartableLift(exercise) ? (
                <PinButton exerciseId={exercise.id} name={exercise.name} isPinned={history.pinnedIds.includes(exercise.id)} />
              ) : (
                <span aria-hidden="true" className="size-11 shrink-0" />
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
