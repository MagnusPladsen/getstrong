import type { Exercise } from '@/db/types'
import type { GuidedPlanInput, PlanItem } from './generator'

/*
 * THE GENERAL WARM-UP OF A START WITH HELP PLAN
 *
 * About five minutes of easy cardio before the first lift, to raise the pulse and warm the joints.
 * It must fit the equipment, and it only uses exercises the library already has.
 *
 *  - In a gym: a cardio machine. The one the person has used most comes first. Without history the treadmill
 *    does, except on a day that is only legs and glutes, where the bike warms knees and hips without the pounding.
 *  - At home: jumping jacks, three short rounds. The library has no other bodyweight cardio that is easy enough
 *    (burpees are too hard for a warm-up, a skipping rope cannot be assumed).
 *
 * The ramp-up sets on the first heavy lift are a different thing and stay where they are.
 */

/** Easy minutes on a machine, or one timed round of another timed exercise. */
export const WARMUP_SECONDS = 300
/** Jumping jacks and other moves counted in reps: short rounds with a breath between. */
const WARMUP_ROUNDS = 3
const WARMUP_REPS = { low: 20, high: 30 }
const WARMUP_ROUND_REST_SEC = 30

const TREADMILL_ID = 'Running_Treadmill'
const BIKE_ID = 'Bicycling_Stationary'
/** Machines every gym has, the gentlest choices only: no stair climber. */
const GYM_WARMUP_IDS: readonly string[] = [TREADMILL_ID, BIKE_ID, 'Rowing_Stationary', 'Elliptical_Trainer', 'Walking_Treadmill']
const HOME_WARMUP_IDS: readonly string[] = ['Jumping_Jacks']
const LOWER_TARGETS: ReadonlySet<string> = new Set(['legs', 'glutes'])

type WarmupInput = Pick<GuidedPlanInput, 'targets' | 'equipment' | 'exercises' | 'doneCounts'>

/** True for an exercise that can be the general warm-up: cardio, or anything measured in distance and time. */
export function isWarmupExercise(exercise: Exercise): boolean {
  return exercise.group === 'cardio' || exercise.setType === 'distance_time'
}

function isLowerBodyDay(targets: WarmupInput['targets']): boolean {
  return targets.length > 0 && targets.every((target) => LOWER_TARGETS.has(target))
}

/** The warm-ups that fit the equipment, best first. */
export function warmupOptions(input: WarmupInput): Exercise[] {
  const isGym = input.equipment.includes('gym')
  const ids = isGym ? [...GYM_WARMUP_IDS, ...HOME_WARMUP_IDS] : HOME_WARMUP_IDS
  const preferred = isGym && isLowerBodyDay(input.targets) ? [BIKE_ID, ...ids] : ids
  const byId = new Map(input.exercises.map((exercise) => [exercise.id, exercise]))
  const fitting = [...new Set(preferred)].flatMap((id) => {
    const exercise = byId.get(id)
    return exercise && !exercise.archived ? [exercise] : []
  })
  const timesDone = (exercise: Exercise) => input.doneCounts?.get(exercise.id) ?? 0
  return fitting.map((exercise, index) => ({ exercise, index })).sort((first, second) => timesDone(second.exercise) - timesDone(first.exercise) || first.index - second.index).map(({ exercise }) => exercise)
}

/** The warm-up row for an exercise: five easy minutes when it is timed, three short rounds when it is counted in reps. */
export function buildWarmupItem(exercise: Exercise): PlanItem {
  const item: PlanItem = { exerciseId: exercise.id, kind: 'isolation', sets: 1, warmupSets: 0, restSec: 0, isWarmup: true }
  if (exercise.setType === 'distance_time' || exercise.setType === 'time') return { ...item, durationSec: WARMUP_SECONDS }
  return { ...item, sets: WARMUP_ROUNDS, repsLow: WARMUP_REPS.low, repsHigh: WARMUP_REPS.high, restSec: WARMUP_ROUND_REST_SEC }
}

/** The general warm-up for a plan, or undefined when the library holds none that fits (the person archived them). */
export function pickWarmup(input: WarmupInput): PlanItem | undefined {
  const [best] = warmupOptions(input)
  return best ? buildWarmupItem(best) : undefined
}
