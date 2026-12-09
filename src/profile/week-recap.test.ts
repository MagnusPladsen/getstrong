import type { Exercise, SetEntry } from '@/db/types'
import type { WorkoutInput, WorkoutXp, XpProfile } from '@/xp/xp-engine'
import { buildWeekRecap } from './week-recap'

const bench = { id: 'bench', setType: 'weight_reps', primaryMuscles: ['chest'], secondaryMuscles: [] } as unknown as Exercise
const WEDNESDAY = new Date(2026, 11, 9, 12).getTime()
const MONDAY = new Date(2026, 11, 7, 9).getTime()
const LAST_WEEK = new Date(2026, 11, 2, 9).getTime()

function workout(id: string, startedAt: number): WorkoutInput {
  const set: SetEntry = { id: `${id}-set`, sessionId: id, sessionExerciseId: 'x', exerciseId: 'bench', order: 0, done: true, weightKg: 100, reps: 5 }
  return { session: { id, name: id, startedAt, endedAt: startedAt + 3_600_000, comment: '' }, entries: [{ exercise: bench, sets: [set] }] }
}

function xpFor(id: string, startedAt: number, xp: number): WorkoutXp {
  return { sessionId: id, startedAt, isCounted: true, xp, records: [{}] } as unknown as WorkoutXp
}

const workouts = [workout('mon', MONDAY), workout('wed', WEDNESDAY), workout('old', LAST_WEEK)]
const profile = {
  weeklyGoal: 3,
  workouts: [xpFor('mon', MONDAY, 200), xpFor('wed', WEDNESDAY, 300), xpFor('old', LAST_WEEK, 999)],
} as unknown as XpProfile

describe('buildWeekRecap', () => {
  it('should sum only this week’s counted workouts', () => {
    const recap = buildWeekRecap(workouts, profile, WEDNESDAY)
    expect([recap.workouts, recap.xp, recap.records, recap.volumeKg, recap.sets]).toEqual([2, 500, 2, 1000, 2])
  })

  it('should mark the weekdays trained with Monday first', () => {
    expect(buildWeekRecap(workouts, profile, WEDNESDAY).trainedDays).toEqual([true, false, true, false, false, false, false])
  })

  it('should count the muscles trained this week', () => {
    expect(buildWeekRecap(workouts, profile, WEDNESDAY).muscles).toEqual([{ muscle: 'chest', sets: 2 }])
  })
})
