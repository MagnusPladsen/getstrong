import type { Exercise, SetEntry } from '@/db/types'
import { countMuscleSets, countPlannedMuscleSets, startOfWeek } from './weekly-muscle-sets'

const bench = { id: 'bench', primaryMuscles: ['chest'], secondaryMuscles: ['triceps'] } as Exercise
const exercises = new Map([[bench.id, bench]])

function set(overrides: Partial<SetEntry> = {}): SetEntry {
  return { id: 'a', sessionId: 's', sessionExerciseId: 'x', exerciseId: 'bench', order: 0, done: true, ...overrides }
}

describe('countMuscleSets', () => {
  it('should count a full set for primary muscles', () => {
    expect(countMuscleSets([set(), set()], exercises)[0]).toEqual({ muscle: 'chest', sets: 2 })
  })

  it('should count half a set for secondary muscles', () => {
    expect(countMuscleSets([set(), set()], exercises)[1]).toEqual({ muscle: 'triceps', sets: 1 })
  })

  it('should leave out warm-ups and sets not done', () => {
    expect(countMuscleSets([set({ kind: 'warmup' }), set({ done: false })], exercises)).toEqual([])
  })
})

describe('countPlannedMuscleSets', () => {
  it('should count each planned working set of a template entry', () => {
    expect(countPlannedMuscleSets([{ exerciseId: 'bench', sets: 3 }], exercises)).toEqual([
      { muscle: 'chest', sets: 3 },
      { muscle: 'triceps', sets: 1.5 },
    ])
  })
})

describe('startOfWeek', () => {
  it('should start the week on Monday at midnight', () => {
    const wednesday = new Date(2026, 11, 9, 15, 30).getTime()
    expect(startOfWeek(wednesday)).toBe(new Date(2026, 11, 7).getTime())
  })

  it('should treat Sunday as the end of the week', () => {
    const sunday = new Date(2026, 11, 13, 10).getTime()
    expect(startOfWeek(sunday)).toBe(new Date(2026, 11, 7).getTime())
  })
})
