import type { Exercise, SetEntry } from '@/db/types'
import { describeDeletionImpact, sessionDeletionImpact } from './deletion-impact'
import type { XpInput } from './xp-engine'

const bench = {
  id: 'bench', name: 'Bench', group: 'chest', equipment: 'barbell', primaryMuscles: ['chest'], secondaryMuscles: [],
  instructions: [], setType: 'weight_reps', isCustom: false, archived: false,
} as Exercise

function sets(count: number): SetEntry[] {
  return Array.from({ length: count }, (_, order) => ({
    id: `s${order}`, sessionId: '', sessionExerciseId: '', exerciseId: 'bench', order, done: true, weightKg: 60, reps: 5,
  }))
}

const input: XpInput = {
  workouts: [{ session: { id: 'w1', name: 'Push', startedAt: 0, endedAt: 60_000, comment: '' }, entries: [{ exercise: bench, sets: sets(3) }] }],
  sources: { templates: [], exercises: [], journal: [] },
  weeklyGoal: 3,
  now: 0,
}

describe('sessionDeletionImpact', () => {
  it('should report the XP and achievements a deleted workout takes with it', () => {
    expect(sessionDeletionImpact(input, 'w1')).toMatchObject({ xpLost: 140, lostAchievements: ['First workout'] })
  })

  it('should report nothing lost for a workout that is not in the history', () => {
    expect(describeDeletionImpact(sessionDeletionImpact(input, 'missing'))).toBeUndefined()
  })
})
