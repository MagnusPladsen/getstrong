import adviceById from './exercise-advice.json'

export interface ExerciseAdvice {
  spotter?: boolean
  advanced?: boolean
  tips?: string[]
}

const ADVICE: Record<string, ExerciseAdvice> = adviceById

/** Safety advice for a built-in exercise, or undefined when there is nothing to add. */
export function getExerciseAdvice(exerciseId: string): ExerciseAdvice | undefined {
  return ADVICE[exerciseId]
}
