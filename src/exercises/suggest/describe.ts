import type { Exercise, Muscle, MuscleGroup } from '@/db/types'
import { traitsOf } from '@/workout/guided/exercise-traits'

/** The body areas suggestions reason about. The same areas Start with help offers. */
export const AREAS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core'] as const
export type Area = (typeof AREAS)[number]

export type MoveKind = 'compound' | 'isolation' | 'core' | 'cardio' | 'other'
/** Where an exercise counts when the kind of session is worked out. */
export type Side = 'push' | 'pull' | 'legs' | 'core' | 'none'

/** What the suggestions need to know about one exercise. */
export interface Described {
  exercise: Exercise
  /** The area it mainly trains; undefined for cardio and for an exercise with no muscles set. */
  area?: Area
  /** Two exercises with the same pattern are near-identical (barbell and dumbbell bench press). */
  pattern: string
  /** Close cousins share a family (two kinds of row). */
  family: string
  kind: MoveKind
  side: Side
  /** 1 fits a beginner, 2 needs some practice, 3 is a technical lift. */
  level: 1 | 2 | 3
  /** Kit the exercise cannot be done without. */
  needs: readonly string[]
  isStaple: boolean
  isBeginnerOnly: boolean
}

const AREA_OF_MUSCLE: Readonly<Partial<Record<Muscle, Area>>> = {
  abdominals: 'core',
  abductors: 'glutes',
  adductors: 'legs',
  biceps: 'biceps',
  calves: 'legs',
  chest: 'chest',
  glutes: 'glutes',
  hamstrings: 'legs',
  lats: 'back',
  lower_back: 'back',
  middle_back: 'back',
  quadriceps: 'legs',
  shoulders: 'shoulders',
  traps: 'back',
  triceps: 'triceps',
}

const AREA_OF_GROUP: Readonly<Partial<Record<MuscleGroup, Area>>> = { chest: 'chest', back: 'back', shoulders: 'shoulders', legs: 'legs', core: 'core' }

const KIT_BY_EQUIPMENT: Readonly<Record<string, readonly string[]>> = {
  'body only': [],
  '': [],
  dumbbell: ['dumbbells'],
  kettlebells: ['kettlebell'],
  barbell: ['barbell'],
  'e-z curl bar': ['barbell'],
  cable: ['cable'],
  machine: ['machine'],
  bands: ['bands'],
}

const PUSH_AREAS: ReadonlySet<Area> = new Set(['chest', 'shoulders', 'triceps'])
const PULL_AREAS: ReadonlySet<Area> = new Set(['back', 'biceps'])
/** A custom exercise with at least this many helping muscles is treated as a compound lift. */
const COMPOUND_SECONDARY_COUNT = 2

function isArea(value: unknown): value is Area {
  return AREAS.some((area) => area === value)
}

function sideOf(area: Area | undefined, pattern: string): Side {
  if (!area) return 'none'
  // A deadlift is stored under the lower back, but it is trained with the legs.
  if (pattern === 'hinge') return 'legs'
  if (pattern === 'rear-delt' || pattern === 'prone-raise') return 'pull'
  if (PUSH_AREAS.has(area)) return 'push'
  if (PULL_AREAS.has(area)) return 'pull'
  return area === 'core' ? 'core' : 'legs'
}

/** Read from the exercise's own muscles, group and equipment: used when the trait tables say nothing. */
function describeFromData(exercise: Exercise): Described {
  const isCardio = exercise.group === 'cardio' || exercise.setType === 'distance_time'
  const firstMuscle = exercise.primaryMuscles[0]
  const area = isCardio ? undefined : ((firstMuscle && AREA_OF_MUSCLE[firstMuscle]) ?? AREA_OF_GROUP[exercise.group])
  const pattern = `own:${exercise.id}`
  const kind: MoveKind = isCardio ? 'cardio' : !area ? 'other' : area === 'core' ? 'core' : exercise.secondaryMuscles.length >= COMPOUND_SECONDARY_COUNT ? 'compound' : 'isolation'
  return {
    exercise,
    area,
    pattern,
    family: pattern,
    kind,
    side: sideOf(area, pattern),
    level: 1,
    needs: KIT_BY_EQUIPMENT[exercise.equipment.trim().toLowerCase()] ?? ['other'],
    isStaple: exercise.isCustom,
    isBeginnerOnly: false,
  }
}

/**
 * One exercise as the suggestions see it. The movement pattern, level and kit come from the Start with help
 * trait tables when they know the exercise; anything they leave out falls back to the stored muscles and equipment.
 */
export function describeExercise(exercise: Exercise): Described {
  const fallback = describeFromData(exercise)
  let traits: ReturnType<typeof traitsOf>
  try {
    traits = traitsOf(exercise)
  } catch {
    traits = undefined
  }
  if (!traits || !isArea(traits.target)) return fallback
  const pattern = traits.pattern || fallback.pattern
  return {
    exercise,
    area: traits.target,
    pattern,
    family: traits.family || pattern,
    kind: traits.kind ?? fallback.kind,
    side: sideOf(traits.target, pattern),
    level: traits.level ?? 1,
    needs: traits.needs ?? fallback.needs,
    isStaple: traits.isStaple ?? fallback.isStaple,
    isBeginnerOnly: traits.isBeginnerOnly ?? false,
  }
}
