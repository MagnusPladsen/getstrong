import figureIds from './exercise-figures.json'

const FIGURE_IDS = new Set<string>(figureIds)

export function hasExerciseFigure(exerciseId: string): boolean {
  return FIGURE_IDS.has(exerciseId)
}
