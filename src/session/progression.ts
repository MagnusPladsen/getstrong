import type { Exercise } from '@/db/types'
import type { SessionSets } from '@/progress/progress-data'

export const REP_RANGE = { min: 8, max: 12 } as const
const UPPER_BODY_STEP_KG = 2.5
const LOWER_BODY_STEP_KG = 5
const DELOAD_FACTOR = 0.9
const ROUNDING_KG = 2.5
/** RPE 9.5–10: at most half a rep left, too close to the limit to add weight yet. */
const AT_LIMIT_RPE = 9.5

export type Suggestion =
  | { kind: 'increase'; weightKg: number; reps: number; lastReps: number[] }
  | { kind: 'stay'; weightKg: number; lastReps: number[]; isAtLimit?: boolean }
  | { kind: 'deload'; weightKg: number; reps: number; lastReps: number[] }
  | { kind: 'addReps'; lastReps: number[] }

interface WorkingSummary {
  weightKg: number
  reps: number[]
  isAtLimit: boolean
}

function roundWeight(weightKg: number): number {
  return Math.round(weightKg / ROUNDING_KG) * ROUNDING_KG
}

function summarize(session: SessionSets | undefined): WorkingSummary | undefined {
  const sets = session?.sets.filter((set) => (set.reps ?? 0) > 0 && set.kind !== 'warmup') ?? []
  if (sets.length === 0) return undefined
  const weightKg = Math.max(...sets.map((set) => set.weightKg ?? 0))
  const topSets = sets.filter((set) => (set.weightKg ?? 0) === weightKg)
  return { weightKg, reps: topSets.map((set) => set.reps ?? 0), isAtLimit: topSets.some((set) => (set.rpe ?? 0) >= AT_LIMIT_RPE) }
}

function stepFor(exercise: Exercise): number {
  return exercise.group === 'legs' ? LOWER_BODY_STEP_KG : UPPER_BODY_STEP_KG
}

export function suggestProgression(exercise: Exercise, history: SessionSets[]): Suggestion | undefined {
  if (exercise.setType !== 'weight_reps' && exercise.setType !== 'bodyweight_reps') return undefined
  const last = summarize(history[history.length - 1])
  if (!last) return undefined
  const hitTop = last.reps.every((reps) => reps >= REP_RANGE.max)
  const missedBottom = last.reps.some((reps) => reps < REP_RANGE.min)
  const step = stepFor(exercise)

  if (hitTop && last.isAtLimit) return { kind: 'stay', weightKg: last.weightKg, lastReps: last.reps, isAtLimit: true }
  if (hitTop) {
    const weightKg = exercise.isAssisted ? Math.max(0, last.weightKg - step) : last.weightKg + step
    if (exercise.setType === 'bodyweight_reps' && last.weightKg === 0) return { kind: 'addReps', lastReps: last.reps }
    return { kind: 'increase', weightKg, reps: REP_RANGE.min, lastReps: last.reps }
  }
  const previous = summarize(history[history.length - 2])
  const isStuckLow = missedBottom && previous?.weightKg === last.weightKg && previous.reps.some((reps) => reps < REP_RANGE.min)
  if (isStuckLow && last.weightKg > 0 && !exercise.isAssisted) {
    return { kind: 'deload', weightKg: roundWeight(last.weightKg * DELOAD_FACTOR), reps: REP_RANGE.min, lastReps: last.reps }
  }
  return { kind: 'stay', weightKg: last.weightKg, lastReps: last.reps }
}
