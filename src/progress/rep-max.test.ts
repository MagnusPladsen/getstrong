import type { SetEntry } from '@/db/types'
import { bestOneRepMax, buildRepMaxTable } from './rep-max'

function makeSet(weightKg: number | undefined, reps: number | undefined): SetEntry {
  return { id: crypto.randomUUID(), sessionId: 's', sessionExerciseId: 'r', exerciseId: 'e', order: 0, done: true, weightKg, reps }
}

describe('bestOneRepMax', () => {
  it('should take the highest estimate across sets', () => {
    expect(bestOneRepMax([makeSet(100, 5), makeSet(110, 1), makeSet(90, 10)])).toBeCloseTo(120)
  })

  it('should ignore sets above 12 reps and sets missing weight or reps', () => {
    expect(bestOneRepMax([makeSet(60, 20), makeSet(undefined, 5), makeSet(80, undefined)])).toBe(0)
  })
})

describe('buildRepMaxTable', () => {
  it('should not drop below the set it was estimated from when the max was rounded for display', () => {
    const oneRepMax = Math.round(bestOneRepMax([makeSet(80, 5)]) * 100) / 100
    expect(buildRepMaxTable(oneRepMax, 2.5).find((row) => row.reps === 5)).toEqual({ reps: 5, weight: 80 })
  })

  it('should start at the one-rep max and round down to the loading step', () => {
    const table = buildRepMaxTable(120, 2.5)
    expect(table[0]).toEqual({ reps: 1, weight: 120 })
    expect(table.find((row) => row.reps === 5)).toEqual({ reps: 5, weight: 102.5 })
    expect(table.find((row) => row.reps === 10)).toEqual({ reps: 10, weight: 90 })
  })

  it('should never increase as reps go up', () => {
    const weights = buildRepMaxTable(87.3, 2.5).map((row) => row.weight)
    expect(weights).toEqual([...weights].sort((first, second) => second - first))
  })
})
