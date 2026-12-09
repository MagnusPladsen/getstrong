import type { SetEntry } from '@/db/types'
import { estimateOneRepMax } from './progress-data'

export const REP_MAX_REPS = [1, 2, 3, 4, 5, 6, 8, 10, 12] as const
const MAX_REPS_FOR_ESTIMATE = 12
/** The max arrives rounded to 0.01, so allow that much before rounding down a step. */
const DISPLAY_ROUNDING_SLACK = 0.01

export interface RepMaxRow {
  reps: number
  weight: number
}

/** Best estimated one-rep max from sets of 12 reps or fewer; the formula drifts beyond that. */
export function bestOneRepMax(sets: SetEntry[]): number {
  return sets.reduce((best, set) => {
    if (set.weightKg === undefined || set.reps === undefined || set.reps > MAX_REPS_FOR_ESTIMATE) return best
    return Math.max(best, estimateOneRepMax(set.weightKg, set.reps))
  }, 0)
}

/** Weights for each rep count from a one-rep max (inverse Epley), rounded down to the loading step. */
export function buildRepMaxTable(oneRepMax: number, step: number): RepMaxRow[] {
  return REP_MAX_REPS.map((reps) => {
    const exact = reps === 1 ? oneRepMax : oneRepMax / (1 + reps / 30)
    return { reps, weight: Math.floor((exact + DISPLAY_ROUNDING_SLACK) / step) * step }
  })
}
