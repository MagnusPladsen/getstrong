import { createDb, newId, type GetStrongDb } from '@/db/db'
import type { SetEntry } from '@/db/types'
import {
  buildProgressSeries,
  estimateOneRepMax,
  listTrainedExercises,
  listExerciseSessions,
  loadExerciseHistory,
  metricsForSetType,
} from './progress-data'

function makeSet(values: Partial<SetEntry>): SetEntry {
  return {
    id: newId(),
    sessionId: 's1',
    sessionExerciseId: 'se1',
    exerciseId: 'bench',
    order: 0,
    done: true,
    ...values,
  }
}

describe('estimateOneRepMax', () => {
  it('should return the weight itself for a single rep', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100)
  })

  it('should apply the Epley formula for multiple reps', () => {
    expect(estimateOneRepMax(100, 6)).toBeCloseTo(120)
  })

  it('should return 0 when reps or weight are missing', () => {
    expect(estimateOneRepMax(100, 0) + estimateOneRepMax(0, 5)).toBe(0)
  })
})

describe('metricsForSetType', () => {
  it('should offer 1RM only for weight × reps', () => {
    expect(metricsForSetType('weight_reps')).toContain('estimatedOneRepMax')
    expect(metricsForSetType('bodyweight_reps')).not.toContain('estimatedOneRepMax')
  })
})

describe('buildProgressSeries', () => {
  const history = [
    { date: 1, sets: [makeSet({ weightKg: 80, reps: 8 }), makeSet({ weightKg: 85, reps: 5 })] },
    { date: 2, sets: [makeSet({ weightKg: 90, reps: 3 })] },
  ]

  it('should use the heaviest set for top weight', () => {
    expect(buildProgressSeries(history, 'topWeight')).toEqual([
      { date: 1, value: 85 },
      { date: 2, value: 90 },
    ])
  })

  it('should sum weight × reps for volume', () => {
    expect(buildProgressSeries(history, 'volume')[0].value).toBe(80 * 8 + 85 * 5)
  })

  it('should skip sessions with no value for the metric', () => {
    expect(buildProgressSeries(history, 'longestTime')).toEqual([])
  })
})

describe('history queries', () => {
  let db: GetStrongDb

  beforeEach(async () => {
    db = createDb(`progress-${newId()}`)
    await db.sessions.bulkAdd([
      { id: 'old', name: 'A', startedAt: 100, endedAt: 200, comment: '' },
      { id: 'new', name: 'B', startedAt: 300, endedAt: 400, comment: '' },
      { id: 'active', name: 'C', startedAt: 500, comment: '' },
    ])
    await db.sets.bulkAdd([
      makeSet({ sessionId: 'new', weightKg: 90, reps: 3 }),
      makeSet({ sessionId: 'old', weightKg: 80, reps: 8 }),
      makeSet({ sessionId: 'old', weightKg: 85, reps: 5, done: false }),
      makeSet({ sessionId: 'active', weightKg: 100, reps: 1 }),
    ])
  })

  afterEach(() => db.delete())

  it('should load only done sets from finished sessions, oldest first', async () => {
    const history = await loadExerciseHistory(db, 'bench')
    expect(history.map(({ date, sets }) => [date, sets.length])).toEqual([
      [100, 1],
      [300, 1],
    ])
  })

  it('should name each finished session when listing an exercise history', async () => {
    const sessions = await listExerciseSessions(db, 'bench')
    expect(sessions.map(({ sessionId, name, date }) => ({ sessionId, name, date }))).toEqual([
      { sessionId: 'old', name: 'A', date: 100 },
      { sessionId: 'new', name: 'B', date: 300 },
    ])
  })

  it('should list trained exercises with session count and last date', async () => {
    expect(await listTrainedExercises(db)).toEqual([{ exerciseId: 'bench', sessionCount: 2, lastDate: 300 }])
  })
})
