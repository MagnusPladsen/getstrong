import type { Exercise } from '@/db/types'
import { getExerciseAdvice, type ExerciseAdvice } from './exercise-advice'
import { hasExerciseFigure } from './exercise-figures'

interface HowToContent {
  hasFigure: boolean
  advice: ExerciseAdvice | undefined
  steps: string[]
  isEmpty: boolean
}

/** What there is to show about doing an exercise. Custom exercises have no figure or advice. */
export function readHowToContent(exercise: Exercise): HowToContent {
  const hasFigure = !exercise.isCustom && hasExerciseFigure(exercise.id)
  const advice = exercise.isCustom ? undefined : getExerciseAdvice(exercise.id)
  const steps = exercise.instructions
  return { hasFigure, advice, steps, isEmpty: !hasFigure && advice === undefined && steps.length === 0 }
}

/** Whether the how-to sheet has anything to show for the exercise: a drawing, advice or steps. */
export function hasHowToContent(exercise: Exercise): boolean {
  return !readHowToContent(exercise).isEmpty
}
