import type { Exercise, Session, SessionExercise, SetEntry } from '@/db/types'
import { buildWorkoutCsv, type CsvSource } from './csv-export'

const exercise = { id: 'e1', name: 'Bench Press' } as Exercise
const session: Session = { id: 's1', name: 'Push, "heavy"', startedAt: 0, endedAt: 3_600_000, comment: '' }
const entry: SessionExercise = { id: 'x1', sessionId: 's1', exerciseId: 'e1', order: 0, note: '' }

function set(overrides: Partial<SetEntry>): SetEntry {
  return { id: 'set', sessionId: 's1', sessionExerciseId: 'x1', exerciseId: 'e1', order: 0, done: true, ...overrides }
}

function build(sets: SetEntry[], sessions: Session[] = [session]): string[] {
  const source: CsvSource = { sessions, sessionExercises: [entry], sets, exercises: [exercise] }
  return buildWorkoutCsv(source, 'kg').split('\n')
}

describe('buildWorkoutCsv', () => {
  it('should write one row per done set after the header', () => {
    expect(build([set({ weightKg: 80, reps: 8 }), set({ id: 'b', order: 1, done: false })])).toHaveLength(2)
  })

  it('should quote cells that contain commas or quotes', () => {
    expect(build([set({ weightKg: 80, reps: 8 })])[1]).toContain('"Push, ""heavy"""')
  })

  it('should include weight, reps, set type and RPE', () => {
    expect(build([set({ weightKg: 80, reps: 8, rpe: 8.5, kind: 'drop' })])[1]).toContain(',1,drop,80,kg,8,,,8.5,')
  })

  it('should leave out workouts that are still in progress', () => {
    expect(build([set({ weightKg: 80 })], [{ ...session, endedAt: undefined }])).toHaveLength(1)
  })
})
