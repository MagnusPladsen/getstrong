import type { Exercise, SetEntry } from '@/db/types'
import { suggestProgression } from './progression'

const bench: Exercise = {
  id: 'bench',
  name: 'Bench',
  group: 'chest',
  equipment: 'barbell',
  primaryMuscles: [],
  secondaryMuscles: [],
  instructions: [],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}

function session(date: number, weightKg: number, reps: number[], extra: Partial<SetEntry> = {}) {
  const sets = reps.map(
    (count, order): SetEntry => ({
      id: `${date}-${order}`,
      sessionId: String(date),
      sessionExerciseId: 'se',
      exerciseId: 'bench',
      order,
      done: true,
      weightKg,
      reps: count,
      ...extra,
    }),
  )
  return { date, sets }
}

describe('suggestProgression', () => {
  it('should suggest more weight when every set hit the top of the range', () => {
    expect(suggestProgression(bench, [session(1, 60, [12, 12, 12])])).toEqual({
      kind: 'increase',
      weightKg: 62.5,
      reps: 8,
      lastReps: [12, 12, 12],
    })
  })

  it('should add 5 kg for leg exercises', () => {
    const squat = { ...bench, group: 'legs' as const }
    expect(suggestProgression(squat, [session(1, 100, [12, 12])])).toMatchObject({ kind: 'increase', weightKg: 105 })
  })

  it('should suggest staying at the weight inside the range', () => {
    expect(suggestProgression(bench, [session(1, 60, [10, 9, 8])])).toEqual({
      kind: 'stay',
      weightKg: 60,
      lastReps: [10, 9, 8],
    })
  })

  it('should suggest a 10% deload after two sessions below the range', () => {
    const history = [session(1, 100, [7, 6]), session(2, 100, [6, 5])]
    expect(suggestProgression(bench, history)).toMatchObject({ kind: 'deload', weightKg: 90 })
  })

  it('should lower assistance on an assisted exercise', () => {
    const assisted = { ...bench, isAssisted: true }
    expect(suggestProgression(assisted, [session(1, 30, [12, 12])])).toMatchObject({ kind: 'increase', weightKg: 27.5 })
  })

  it('should give no suggestion without history or for timed exercises', () => {
    expect(suggestProgression(bench, [])).toBeUndefined()
    expect(suggestProgression({ ...bench, setType: 'time' }, [session(1, 0, [1])])).toBeUndefined()
  })

  it('should hold the weight when the top of the range was reached at your limit', () => {
    expect(suggestProgression(bench, [session(1, 60, [12, 12, 12], { rpe: 10 })])).toEqual({
      kind: 'stay',
      weightKg: 60,
      lastReps: [12, 12, 12],
      isAtLimit: true,
    })
  })

  it('should still suggest more weight when the sets felt manageable', () => {
    expect(suggestProgression(bench, [session(1, 60, [12, 12, 12], { rpe: 8 })])?.kind).toBe('increase')
  })

  it('should ignore warm-up sets when judging the reps', () => {
    const pullUp: Exercise = { ...bench, setType: 'bodyweight_reps', group: 'back' }
    const last = session(1, 0, [12, 12])
    last.sets.unshift({ ...last.sets[0], id: 'warmup', reps: 5, kind: 'warmup' })
    expect(suggestProgression(pullUp, [last])?.kind).toBe('addReps')
  })
})
