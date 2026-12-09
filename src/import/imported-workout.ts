import type { SetKind } from '@/db/types'

export interface ImportedSet {
  kind: SetKind
  weightKg?: number
  reps?: number
  durationSec?: number
  distanceM?: number
  rpe?: number
}

export interface ImportedExercise {
  name: string
  note: string
  supersetKey?: string
  sets: ImportedSet[]
}

export interface ImportedWorkout {
  name: string
  startedAt: number
  endedAt: number
  comment: string
  exercises: ImportedExercise[]
}

export const IMPORT_SOURCES = ['strong', 'hevy'] as const
export type ImportSource = (typeof IMPORT_SOURCES)[number]

export function parseOptionalNumber(text: string): number | undefined {
  if (text.trim() === '') return undefined
  const value = Number(text.replace(',', '.'))
  return Number.isFinite(value) ? value : undefined
}

export function hasSetValues(set: ImportedSet): boolean {
  return [set.weightKg, set.reps, set.durationSec, set.distanceM].some((value) => value !== undefined && value !== 0)
}

/** Groups rows into workouts and exercises, keeping first-seen order. */
export class WorkoutCollector {
  private readonly workouts = new Map<string, ImportedWorkout>()

  workout(key: string, create: () => ImportedWorkout): ImportedWorkout {
    let workout = this.workouts.get(key)
    if (!workout) {
      workout = create()
      this.workouts.set(key, workout)
    }
    return workout
  }

  static exercise(workout: ImportedWorkout, name: string): ImportedExercise {
    let exercise = workout.exercises.find((entry) => entry.name === name)
    if (!exercise) {
      exercise = { name, note: '', sets: [] }
      workout.exercises.push(exercise)
    }
    return exercise
  }

  result(): ImportedWorkout[] {
    return [...this.workouts.values()]
      .map((workout) => ({ ...workout, exercises: workout.exercises.filter((exercise) => exercise.sets.length > 0) }))
      .filter((workout) => workout.exercises.length > 0)
  }
}
