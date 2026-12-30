import type { SetEntry } from '@/db/types'
import type { SessionDetail } from './session-repo'

type ExerciseEntry = SessionDetail['exercises'][number]

function firstOpenSet(entries: ExerciseEntry[]): SetEntry | undefined {
  for (const entry of entries) {
    const open = entry.sets.find((set) => !set.done)
    if (open) return open
  }
  return undefined
}

/** The set ticked most recently. Sets ticked before tick times were stored count as oldest. */
function latestDoneSet(exercises: ExerciseEntry[]): SetEntry | undefined {
  let latest: SetEntry | undefined
  for (const set of exercises.flatMap((entry) => entry.sets)) {
    if (set.done && (latest === undefined || (set.completedAt ?? 0) >= (latest.completedAt ?? 0))) latest = set
  }
  return latest
}

/** Everything after `index`, then everything up to and including it. */
function rotateAfter<Item>(items: Item[], index: number): Item[] {
  return [...items.slice(index + 1), ...items.slice(0, index + 1)]
}

/**
 * The set to do next, judged from the set you ticked last: the next open set of the same exercise,
 * or the next exercise in the round when it is part of a superset. When that exercise is finished it is
 * the first open set further down, then anything skipped above. Undefined when every set is ticked.
 */
export function findNextSet(exercises: ExerciseEntry[]): SetEntry | undefined {
  const latest = latestDoneSet(exercises)
  const currentIndex = latest ? exercises.findIndex((entry) => entry.sessionExercise.id === latest.sessionExerciseId) : -1
  const current = exercises[currentIndex]
  if (!current) return firstOpenSet(exercises)
  const { supersetId } = current.sessionExercise
  if (supersetId === undefined) return firstOpenSet([current]) ?? firstOpenSet(rotateAfter(exercises, currentIndex))
  const round = exercises.filter((entry) => entry.sessionExercise.supersetId === supersetId)
  return firstOpenSet(rotateAfter(round, round.indexOf(current))) ?? firstOpenSet(rotateAfter(exercises, currentIndex))
}
