import type { Exercise, SessionExercise, SetEntry } from '@/db/types'
import { findNextSet } from './next-set'

const exercise = { id: 'exercise' } as Exercise

/** `sets` is one entry per set: a number is the time it was ticked, null means not done yet. */
function entry(id: string, sets: (number | null)[], supersetId?: string) {
  const sessionExercise = { id, sessionId: 'session', exerciseId: 'exercise', order: 0, note: '', supersetId } as SessionExercise
  return {
    sessionExercise,
    exercise,
    sets: sets.map((completedAt, order): SetEntry => ({
      id: `${id}-${order + 1}`,
      sessionId: 'session',
      sessionExerciseId: id,
      exerciseId: 'exercise',
      order,
      done: completedAt !== null,
      completedAt: completedAt ?? undefined,
    })),
  }
}

test('should start with the first set of the workout', () => {
  expect(findNextSet([entry('squat', [null, null]), entry('bench', [null])])?.id).toBe('squat-1')
})

test('should stay on the exercise you ticked last, even when an earlier one has open sets', () => {
  expect(findNextSet([entry('squat', [null, null]), entry('bench', [10, null])])?.id).toBe('bench-2')
})

test('should move down to the next exercise when this one is finished, then back up to skipped sets', () => {
  expect(findNextSet([entry('squat', [null]), entry('bench', [10, 20]), entry('row', [null])])?.id).toBe('row-1')
  expect(findNextSet([entry('squat', [null]), entry('bench', [10, 20])])?.id).toBe('squat-1')
})

test('should alternate between the exercises of a superset', () => {
  const afterFirst = [entry('curl', [10, null], 'a'), entry('dip', [null, null], 'a')]
  expect(findNextSet(afterFirst)?.id).toBe('dip-1')
  const afterRound = [entry('curl', [10, null], 'a'), entry('dip', [20, null], 'a')]
  expect(findNextSet(afterRound)?.id).toBe('curl-2')
})

test('should have no next set when everything is ticked', () => {
  expect(findNextSet([entry('squat', [10])])).toBeUndefined()
})
