import type { Exercise, SetEntry } from '@/db/types'
import type { SessionDetail } from '@/session/session-repo'
import { buildWorkoutSummary } from './workout-summary'

const bench: Exercise = {
  id: 'bench',
  name: 'Bench Press',
  group: 'chest',
  equipment: 'barbell',
  primaryMuscles: ['chest'],
  secondaryMuscles: [],
  instructions: [],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}

function makeSet(order: number, overrides: Partial<SetEntry>): SetEntry {
  return { id: `s${order}`, sessionId: 'w', sessionExerciseId: 'se', exerciseId: 'bench', order, done: true, ...overrides }
}

function makeDetail(sets: SetEntry[], comment = ''): SessionDetail {
  return {
    session: { id: 'w', name: 'Push Day', startedAt: new Date(2026, 11, 3, 18).getTime(), endedAt: new Date(2026, 11, 3, 18, 45).getTime(), comment },
    exercises: [{ sessionExercise: { id: 'se', sessionId: 'w', exerciseId: 'bench', order: 0, note: '' }, exercise: bench, sets }],
  }
}

describe('buildWorkoutSummary', () => {
  it('should list the workout, then each set with warm-ups marked W', () => {
    const summary = buildWorkoutSummary(
      makeDetail([makeSet(0, { kind: 'warmup', weightKg: 40, reps: 10 }), makeSet(1, { weightKg: 100, reps: 5 })]),
      'kg',
    )
    expect(summary).toBe(
      ['Push Day', 'Thu 3 Dec · 45 min · 500 kg', '', 'Bench Press', 'W. 40 × 10', '1. 100 × 5', '', 'Logged with GetStrong'].join('\n'),
    )
  })

  it('should leave out exercises without done sets', () => {
    const summary = buildWorkoutSummary(makeDetail([makeSet(0, { done: false, weightKg: 100, reps: 5 })]), 'kg')
    expect(summary).not.toContain('Bench Press')
  })

  it('should add the workout comment', () => {
    expect(buildWorkoutSummary(makeDetail([], 'Felt strong'), 'kg')).toContain('\nFelt strong\n')
  })
})
