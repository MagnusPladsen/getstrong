import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { ExerciseThumb } from '@/exercises/ExerciseThumb'
import { t } from '@/i18n/translate'
import type { RankedItem } from './community-stats'

const SHOWN_COUNT = 5

/** Exercises-tab strip of the exercises most people trained this month. */
export function PopularExercises({ items }: { items: RankedItem[] }) {
  const exercises = useLiveQuery(async () => {
    const found = await db.exercises.bulkGet(items.map((item) => item.id))
    return items
      .map((item, index) => ({ item, exercise: found[index] }))
      .filter((entry) => entry.exercise !== undefined && !entry.exercise.isCustom && !entry.exercise.archived)
      .slice(0, SHOWN_COUNT)
  }, [items])
  if (!exercises || exercises.length === 0) return null

  return (
    <section aria-label={t('community.popularWithOthers')} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{t('community.popularWithOthers')}</h2>
      <p className="-mt-1 text-sm text-muted-foreground">{t('community.popularHint')}</p>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {exercises.map(({ item, exercise }) => (
          <li key={item.id} className="shrink-0">
            <Link
              to={`/exercises/${item.id}`}
              className="flex h-full w-36 flex-col gap-2 rounded-xl border border-border bg-card p-3 hover:bg-secondary"
            >
              <ExerciseThumb exerciseId={item.id} name={exercise?.name ?? ''} muscles={exercise?.primaryMuscles} />
              <span className="line-clamp-2 text-sm font-medium">{exercise?.name}</span>
              {item.people !== undefined && <span className="text-xs text-muted-foreground">{t('community.people', { count: item.people })}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
