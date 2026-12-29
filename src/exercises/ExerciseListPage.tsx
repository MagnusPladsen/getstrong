import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PopularExercises } from '@/community/PopularExercises'
import { useCommunityStats } from '@/community/use-community-stats'
import { db } from '@/db/db'
import { ExerciseSummary } from './ExerciseSummary'
import GroupChips from './GroupChips'
import { useGroupFilter } from './use-group-filter'
import { ExerciseSectionList, ExerciseSortSelect } from './ExerciseSectionList'
import { archiveExercise, listEquipment } from './exercise-repo'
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

export default function ExerciseListPage() {
  const [query, setQuery] = useState('')
  const groupFilter = useGroupFilter()
  const [equipment, setEquipment] = useState('')
  const arranged = useArrangedExercises(query, { group: groupFilter.group, muscle: groupFilter.muscle, equipment: equipment || undefined })
  const equipmentOptions = useLiveQuery(() => listEquipment(db), [], [])
  const community = useCommunityStats()
  const isUnfiltered = query === '' && !groupFilter.group && !groupFilter.muscle && equipment === ''

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4 lg:max-w-4xl">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('exercises.title')}</h1>
        <Link
          to="/exercises/new"
          aria-label={t('exercises.list.newExercise')}
          className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground"
        >
          <Plus aria-hidden="true" />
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
      {community && isUnfiltered && <PopularExercises items={community.exercises} />}
      {arranged && (
        <ExerciseSectionList
          arranged={arranged}
          listClassName="lg:grid lg:grid-cols-2 lg:gap-x-8"
          swipeToArchive={{ label: t('exercises.list.archive'), onArchive: archiveWithUndo }}
          renderExercise={(exercise) => (
            <Link to={`/exercises/${exercise.id}`} className="flex min-h-16 items-center gap-3 py-2 active:opacity-70">
              <ExerciseSummary exercise={exercise} />
            </Link>
          )}
        />
      )}
    </main>
  )
}
