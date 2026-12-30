import { useLiveQuery } from 'dexie-react-hooks'
import { NoMatches } from './NoMatches'
import { ArchiveRestore, ChevronDown, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PopularExercises } from '@/community/PopularExercises'
import { useCommunityStats } from '@/community/use-community-stats'
import { db } from '@/db/db'
import { ExerciseSummary } from './ExerciseSummary'
import { hasHowToContent } from './how-to-content'
import { HowToThumb } from './HowToThumb'
import { PictureHowToHint } from './PictureHowToHint'
import GroupChips from './GroupChips'
import { useGroupFilter } from './use-group-filter'
import { ExerciseSectionList, ExerciseSortSelect } from './ExerciseSectionList'
import { archiveExercise, listArchivedExercises, listEquipment, restoreExercise } from './exercise-repo'
import type { Exercise } from '@/db/types'
import { showToast } from '@/lib/toast'
import { formatEquipmentLabel } from './muscles'
import { useArrangedExercises } from './use-arranged-exercises'
import { intlLocale, t } from '@/i18n/translate'

/** Archives one of your own exercises at once and offers Undo. Past workouts keep it either way. */
async function archiveWithUndo(exercise: Exercise): Promise<void> {
  await archiveExercise(db, exercise.id)
  showToast({
    message: t('exercises.list.archived', { name: exercise.name }),
    action: { label: t('common.undo'), onSelect: () => void db.exercises.update(exercise.id, { archived: false }) },
  })
}

/** Brings an archived exercise back and says so, or says why it could not. */
async function restoreWithToast(exercise: Exercise): Promise<void> {
  const isRestored = await restoreExercise(db, exercise.id)
  showToast(t(isRestored ? 'exercises.list.restored' : 'exercises.list.restoreNameTaken', { name: exercise.name }))
}

/** Your archived exercises, folded away under the list, each with a Restore button. Renders nothing when there are none. */
function ArchivedExercises() {
  const archived = useLiveQuery(() => listArchivedExercises(db), [], [])
  if (archived.length === 0) return null
  return (
    <details className="group rounded-xl border border-border">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {t('exercises.list.archivedTitle', { count: archived.length })}
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <p className="px-4 pb-1 text-sm text-muted-foreground">{t('exercises.list.archivedHint')}</p>
      <ul className="flex flex-col px-4">
        {archived.map((exercise) => (
          <li key={exercise.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-border py-1">
            <span className="min-w-0 flex-1 truncate">{exercise.name}</span>
            <button
              type="button"
              aria-label={t('exercises.list.restoreLabel', { name: exercise.name })}
              onClick={() => void restoreWithToast(exercise)}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium active:bg-secondary"
            >
              <ArchiveRestore aria-hidden="true" className="size-4 text-primary" />
              {t('exercises.list.restore')}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

export default function ExerciseListPage() {
  const [query, setQuery] = useState('')
  const groupFilter = useGroupFilter()
  const [equipment, setEquipment] = useState('')
  const arranged = useArrangedExercises(query, { group: groupFilter.group, muscle: groupFilter.muscle, equipment: equipment || undefined })
  const equipmentOptions = useLiveQuery(() => listEquipment(db), [], [])
  const community = useCommunityStats()
  function clearFilters() {
    setQuery('')
    setEquipment('')
    groupFilter.selectGroup(undefined)
  }
  /** Keeps what was typed and drops the group and equipment that narrow it. */
  function searchEverywhere() {
    setEquipment('')
    groupFilter.selectGroup(undefined)
  }
  const isNarrowed = groupFilter.group !== undefined || groupFilter.muscle !== undefined || equipment !== ''
  const isUnfiltered = query === '' && !groupFilter.group && !groupFilter.muscle && equipment === ''

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4 lg:max-w-4xl">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('exercises.title')}</h1>
        <Link
          to="/exercises/new"
          aria-label={t('exercises.list.newExercise')}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-primary pr-4 pl-3 font-semibold text-primary-foreground"
        >
          <Plus aria-hidden="true" className="size-5" />
          <span aria-hidden="true">{t('exercises.list.new')}</span>
        </Link>
      </header>
      <input
        type="search"
        aria-label={t('exercises.list.search')}
        placeholder={t('exercises.list.search')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      />
      <GroupChips filter={groupFilter} />
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label={t('exercises.list.equipment')}
          value={equipment}
          onChange={(event) => setEquipment(event.target.value)}
          className="min-h-11 rounded-lg border border-border bg-card px-3"
        >
          <option value="">{t('exercises.list.allEquipment')}</option>
          {equipmentOptions
            .map((option) => ({ value: option, label: formatEquipmentLabel(option) }))
            .sort((first, second) => first.label.localeCompare(second.label, intlLocale()))
            .map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
        </select>
        {arranged && <ExerciseSortSelect sort={arranged.sort} hasPopularSort={arranged.hasPopularSort} />}
      </div>
      {arranged && arranged.sections.length > 0 && <PictureHowToHint />}
      {community && isUnfiltered && <PopularExercises items={community.exercises} />}
      {arranged && (
        <ExerciseSectionList
          arranged={arranged}
          listClassName="lg:grid lg:grid-cols-2 lg:gap-x-8"
          swipeToArchive={{ label: t('exercises.list.archive'), onArchive: archiveWithUndo }}
          emptyState={<NoMatches query={query} onClear={clearFilters} onSearchAll={isNarrowed ? searchEverywhere : undefined} createTo={(name) => `/exercises/new?name=${encodeURIComponent(name)}`} />}
          renderExercise={(exercise) => {
            // The picture opens the how-to sheet, the rest of the row opens the exercise page.
            const hasHowTo = hasHowToContent(exercise)
            return (
              <div className="flex items-stretch">
                {hasHowTo && <HowToThumb exercise={exercise} />}
                <Link to={`/exercises/${exercise.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 active:opacity-70">
                  <ExerciseSummary exercise={exercise} hasThumb={!hasHowTo} />
                </Link>
              </div>
            )
          }}
        />
      )}
      {isUnfiltered && <ArchivedExercises />}
    </main>
  )
}
