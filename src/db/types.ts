export const SET_TYPES = ['weight_reps', 'bodyweight_reps', 'time', 'distance_time', 'weight_distance'] as const
export type SetType = (typeof SET_TYPES)[number]

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'legs',
  'core',
  'cardio',
  'full_body',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]

export const MUSCLES = [
  'abdominals',
  'abductors',
  'adductors',
  'biceps',
  'calves',
  'chest',
  'forearms',
  'glutes',
  'hamstrings',
  'lats',
  'lower_back',
  'middle_back',
  'neck',
  'quadriceps',
  'shoulders',
  'traps',
  'triceps',
] as const
export type Muscle = (typeof MUSCLES)[number]

export interface Exercise {
  id: string
  name: string
  group: MuscleGroup
  equipment: string
  primaryMuscles: Muscle[]
  secondaryMuscles: Muscle[]
  instructions: string[]
  setType: SetType
  isCustom: boolean
  archived: boolean
  isAssisted?: boolean
}

export interface TemplateExercise {
  exerciseId: string
  sets: number
  warmupSets?: number
  durationSec?: number
  supersetId?: string
  /** Target reps for the working sets. With `repsTo`, the low end of a range such as 8 to 12. */
  reps?: number
  /** The high end of the target rep range. Only kept together with `reps`. */
  repsTo?: number
}

export interface Template {
  id: string
  name: string
  isDefault: boolean
  archived: boolean
  exercises: TemplateExercise[]
  updatedAt: number
}

export interface Session {
  id: string
  name: string
  templateId?: string
  startedAt: number
  endedAt?: number
  comment: string
}

export interface SessionExercise {
  id: string
  sessionId: string
  exerciseId: string
  order: number
  note: string
  supersetId?: string
}

export const SET_KINDS = ['warmup', 'normal', 'drop', 'failure'] as const
export type SetKind = (typeof SET_KINDS)[number]

export interface SetEntry {
  id: string
  sessionId: string
  sessionExerciseId: string
  exerciseId: string
  order: number
  weightKg?: number
  reps?: number
  durationSec?: number
  distanceM?: number
  done: boolean
  completedAt?: number
  isPrefilled?: boolean
  kind?: SetKind
  rpe?: number
}

export type SetValues = Pick<SetEntry, 'weightKg' | 'reps' | 'durationSec' | 'distanceM'>

export interface StickyNote {
  exerciseId: string
  text: string
  updatedAt: number
}

export type JournalScore = 1 | 2 | 3 | 4 | 5

export const BODY_MEASUREMENTS = ['neck', 'chest', 'waist', 'hips', 'arm', 'thigh'] as const
export type BodyMeasurement = (typeof BODY_MEASUREMENTS)[number]

export const FOOD_KINDS = ['food', 'protein_shake', 'pre_workout', 'mass_gainer', 'creatine', 'other_supplement'] as const
export type FoodKind = (typeof FOOD_KINDS)[number]

/** One thing eaten or taken on a journal day. */
export interface FoodLog {
  id: string
  kind: FoodKind
  name?: string
  proteinG?: number
  amountG?: number
  loggedAt: number
}

export interface JournalEntry {
  date: string
  mood?: JournalScore
  energy?: JournalScore
  sleepHours?: number
  bodyweightKg?: number
  bodyFatPercent?: number
  measurementsCm?: Partial<Record<BodyMeasurement, number>>
  foods?: FoodLog[]
  notes: string
  updatedAt: number
}

export interface Setting {
  key: string
  value: unknown
}
