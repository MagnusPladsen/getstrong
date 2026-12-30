import { createDb, newId, type GetStrongDb } from '@/db/db'
import type { Session, SetEntry } from '@/db/types'
import { buildPrefilledSet, formatPrevious, getPreviousSets, planSets } from './prefill'

let db: GetStrongDb
const exerciseId = 'bench'

beforeEach(() => {
  db = createDb(`prefill-${crypto.randomUUID()}`)
})

function makeSet(sessionId: string, order: number, overrides: Partial<SetEntry> = {}): SetEntry {
  return {
    id: newId(),
    sessionId,
    sessionExerciseId: `${sessionId}-${exerciseId}`,
    exerciseId,
    order,
    done: true,
    ...overrides,
  }
}

async function seedSession(startedAt: number, isFinished: boolean, sets: Partial<SetEntry>[]): Promise<Session> {
  const session: Session = {
    id: newId(),
    name: 'Workout',
    startedAt,
    endedAt: isFinished ? startedAt + 1000 : undefined,
    comment: '',
  }
  await db.sessions.add(session)
  await db.sets.bulkAdd(sets.map((overrides, order) => makeSet(session.id, order, overrides)))
  return session
}

describe('getPreviousSets', () => {
  it('returns [] for an exercise with no history', async () => {
    expect(await getPreviousSets(db, exerciseId)).toEqual([])
  })

  it('returns done sets of the latest finished session by startedAt, ordered', async () => {
    await seedSession(100, true, [{ weightKg: 50, reps: 10 }])
    const latest = await seedSession(200, true, [
      { weightKg: 62, reps: 6, order: 5 },
      { weightKg: 60, reps: 8 },
      { weightKg: 99, reps: 1, done: false },
    ])
    await seedSession(150, true, [{ weightKg: 55, reps: 9 }])

    const previous = await getPreviousSets(db, exerciseId)

    expect(previous.map((set) => set.sessionId)).toEqual([latest.id, latest.id])
    expect(previous.map((set) => set.weightKg)).toEqual([60, 62])
  })

  it('ignores the active session', async () => {
    const finished = await seedSession(100, true, [{ weightKg: 50, reps: 10 }])
    await seedSession(300, false, [{ weightKg: 70, reps: 5 }])

    const previous = await getPreviousSets(db, exerciseId)

    expect(previous.map((set) => set.sessionId)).toEqual([finished.id])
  })

  it('excludes beforeSessionId', async () => {
    const older = await seedSession(100, true, [{ weightKg: 50, reps: 10 }])
    const newer = await seedSession(200, true, [{ weightKg: 60, reps: 8 }])

    const previous = await getPreviousSets(db, exerciseId, newer.id)

    expect(previous.map((set) => set.sessionId)).toEqual([older.id])
  })

  it('skips finished sessions that have no done set for the exercise', async () => {
    const older = await seedSession(100, true, [{ weightKg: 50, reps: 10 }])
    await seedSession(200, true, [{ weightKg: 60, reps: 8, done: false }])

    const previous = await getPreviousSets(db, exerciseId)

    expect(previous.map((set) => set.sessionId)).toEqual([older.id])
  })
})

describe('buildPrefilledSet', () => {
  const previous = [makeSet('p', 0, { weightKg: 60, reps: 8 }), makeSet('p', 1, { weightKg: 62, reps: 6 })]
  const current = [makeSet('c', 0, { weightKg: 70, reps: 5, durationSec: 30, distanceM: 100 })]

  it('uses the previous set at the same index', () => {
    expect(buildPrefilledSet(previous, current, 1)).toEqual({ weightKg: 62, reps: 6 })
  })

  it('falls back to the last current set past the previous sets', () => {
    expect(buildPrefilledSet(previous, current, 2)).toEqual({
      weightKg: 70,
      reps: 5,
      durationSec: 30,
      distanceM: 100,
    })
  })

  it('returns all-undefined without history or current sets', () => {
    const values = buildPrefilledSet([], [], 0)
    expect(values.weightKg).toBeUndefined()
    expect(values.reps).toBeUndefined()
    expect(values.durationSec).toBeUndefined()
    expect(values.distanceM).toBeUndefined()
  })
})

describe('formatPrevious', () => {
  it.each([
    ['weight_reps', { weightKg: 115, reps: 8 }, 'kg', '115 kg × 8'],
    ['weight_reps', { weightKg: 100, reps: 5 }, 'lb', '220.46 lb × 5'],
    ['bodyweight_reps', { weightKg: 10, reps: 6 }, 'kg', '+10 kg × 6'],
  ] as const)('should add the unit to %s sets when asked', (setType, values, unit, expected) => {
    const set = { id: 's', sessionId: 'x', sessionExerciseId: 'y', exerciseId: 'z', order: 0, done: true, ...values }
    expect(formatPrevious(set, setType, unit, { isShowingUnit: true })).toBe(expected)
  })


  it('returns an em dash for no set', () => {
    expect(formatPrevious(undefined, 'weight_reps', 'kg')).toBe('—')
  })

  it('formats weight_reps in kg, dropping a trailing .0', () => {
    expect(formatPrevious(makeSet('s', 0, { weightKg: 80, reps: 8 }), 'weight_reps', 'kg')).toBe('80 × 8')
    expect(formatPrevious(makeSet('s', 0, { weightKg: 82.5, reps: 8 }), 'weight_reps', 'kg')).toBe('82.5 × 8')
  })

  it('converts weight to lb', () => {
    expect(formatPrevious(makeSet('s', 0, { weightKg: 80, reps: 8 }), 'weight_reps', 'lb')).toBe('176.37 × 8')
  })

  it('formats bodyweight with and without added weight', () => {
    expect(formatPrevious(makeSet('s', 0, { weightKg: 10, reps: 8 }), 'bodyweight_reps', 'kg')).toBe('+10 × 8')
    expect(formatPrevious(makeSet('s', 0, { reps: 12 }), 'bodyweight_reps', 'kg')).toBe('× 12')
    expect(formatPrevious(makeSet('s', 0, { weightKg: 0, reps: 12 }), 'bodyweight_reps', 'kg')).toBe('× 12')
  })

  it('formats time as m:ss and h:mm:ss', () => {
    expect(formatPrevious(makeSet('s', 0, { durationSec: 90 }), 'time', 'kg')).toBe('1:30')
    expect(formatPrevious(makeSet('s', 0, { durationSec: 3725 }), 'time', 'kg')).toBe('1:02:05')
  })

  it('formats distance_time with km and duration', () => {
    const set = makeSet('s', 0, { distanceM: 5000, durationSec: 1500 })
    expect(formatPrevious(set, 'distance_time', 'kg')).toBe('5.0 km · 25:00')
  })

  it('omits missing parts', () => {
    expect(formatPrevious(makeSet('s', 0, { distanceM: 2500 }), 'distance_time', 'kg')).toBe('2.5 km')
    expect(formatPrevious(makeSet('s', 0, { weightKg: 80 }), 'weight_reps', 'kg')).toBe('80')
  })
})

describe('planSets with suggested reps', () => {
  it('should fill the reps into an exercise that is all warm-up, such as jumping jacks before lifting', () => {
    const planned = planSets({ sets: 3, warmupSets: 3, reps: 20 }, [])
    expect(planned.map((set) => [set.kind, set.values.reps])).toEqual([['warmup', 20], ['warmup', 20], ['warmup', 20]])
  })

  it('fills the suggested reps into working sets of an exercise never done before', () => {
    const planned = planSets({ sets: 3, warmupSets: 1, reps: 8 }, [])
    expect(planned.map((set) => [set.kind, set.values.reps])).toEqual([['warmup', undefined], [undefined, 8], [undefined, 8]])
  })

  it('keeps last time’s numbers when the exercise was done before', () => {
    const planned = planSets({ sets: 2, warmupSets: 0, reps: 8 }, [makeSet('s', 0, { weightKg: 60, reps: 11 })])
    expect(planned.map((set) => [set.values.weightKg, set.values.reps])).toEqual([[60, 11], [60, 11]])
  })
})
