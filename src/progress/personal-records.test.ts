import { createDb, newId } from '@/db/db'
import type { Exercise, SetEntry } from '@/db/types'
import { buildBodyweightSeries, findPersonalRecords, loadSessionRecords } from './personal-records'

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

const METRICS = ['topWeight', 'estimatedOneRepMax', 'volume'] as const

describe('findPersonalRecords', () => {
  it('should return no records for the first session of an exercise', () => {
    const current = { date: 100, sets: [makeSet({ weightKg: 60, reps: 5 })] }
    expect(findPersonalRecords([current], current, [...METRICS])).toEqual([])
  })

  it('should report a metric that beats every earlier session', () => {
    const earlier = { date: 50, sets: [makeSet({ weightKg: 60, reps: 5 })] }
    const current = { date: 100, sets: [makeSet({ weightKg: 62.5, reps: 3 })] }
    expect(findPersonalRecords([earlier, current], current, [...METRICS]).map((record) => record.metric)).toEqual([
      'topWeight',
    ])
  })

  it('should not count a value that only ties the earlier best', () => {
    const earlier = { date: 50, sets: [makeSet({ weightKg: 60, reps: 5 })] }
    const current = { date: 100, sets: [makeSet({ weightKg: 60, reps: 5 })] }
    expect(findPersonalRecords([earlier, current], current, [...METRICS])).toEqual([])
  })

  it('should ignore sessions logged after the current one', () => {
    const current = { date: 100, sets: [makeSet({ weightKg: 70, reps: 5 })] }
    const earlier = { date: 50, sets: [makeSet({ weightKg: 60, reps: 5 })] }
    const later = { date: 200, sets: [makeSet({ weightKg: 90, reps: 5 })] }
    expect(findPersonalRecords([earlier, current, later], current, ['topWeight'])).toEqual([
      { metric: 'topWeight', value: 70 },
    ])
  })
})

describe('assisted exercises', () => {
  it('should count less assistance as a record', () => {
    const earlier = { date: 50, sets: [makeSet({ weightKg: 30, reps: 8 })] }
    const current = { date: 100, sets: [makeSet({ weightKg: 25, reps: 8 })] }
    expect(findPersonalRecords([earlier, current], current, ['leastAssistance'])).toEqual([
      { metric: 'leastAssistance', value: 25 },
    ])
  })

  it('should not count more assistance as a record', () => {
    const earlier = { date: 50, sets: [makeSet({ weightKg: 25, reps: 8 })] }
    const current = { date: 100, sets: [makeSet({ weightKg: 30, reps: 8 })] }
    expect(findPersonalRecords([earlier, current], current, ['leastAssistance'])).toEqual([])
  })
})

describe('buildBodyweightSeries', () => {
  it('should return entries with a bodyweight in date order', () => {
    const entries = [
      { date: '2026-12-08', bodyweightKg: 81, notes: '', updatedAt: 0 },
      { date: '2026-12-01', notes: 'rest day', updatedAt: 0 },
      { date: '2026-11-30', bodyweightKg: 82, notes: '', updatedAt: 0 },
    ]
    expect(buildBodyweightSeries(entries)).toEqual([
      { date: new Date(2026, 10, 30).getTime(), value: 82 },
      { date: new Date(2026, 11, 8).getTime(), value: 81 },
    ])
  })
})

describe('loadSessionRecords', () => {
  it('should list records per exercise once, even when it appears twice in the workout', async () => {
    const db = createDb(`records-${newId()}`)
    const bench = { id: 'bench', name: 'Bench', setType: 'weight_reps' } as Exercise
    const session = { id: 'new', name: 'B', startedAt: 300, endedAt: 400, comment: '' }
    await db.sessions.bulkAdd([{ id: 'old', name: 'A', startedAt: 100, endedAt: 200, comment: '' }, session])
    await db.sets.bulkAdd([
      makeSet({ sessionId: 'old', weightKg: 80, reps: 5 }),
      makeSet({ sessionId: 'new', weightKg: 85, reps: 5 }),
    ])

    const records = await loadSessionRecords(db, session, [bench, bench])

    expect(records.map((entry) => [entry.exercise.id, entry.records.length])).toEqual([['bench', 3]])
    await db.delete()
  })
})
