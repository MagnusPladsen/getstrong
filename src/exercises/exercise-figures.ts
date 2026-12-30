import figureIds from './exercise-figures.json'
import plainFigureIds from './exercise-figures-plain.json'

const FIGURE_IDS = new Set<string>(figureIds)
const PLAIN_FIGURE_IDS = new Set<string>(plainFigureIds)

export function hasExerciseFigure(exerciseId: string): boolean {
  return FIGURE_IDS.has(exerciseId)
}

/** True when the figure picks out the parts that move with a bold outline. Holds and whole-body moves have none. */
export function hasMovingParts(exerciseId: string): boolean {
  return FIGURE_IDS.has(exerciseId) && !PLAIN_FIGURE_IDS.has(exerciseId)
}
