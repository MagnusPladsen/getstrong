import type { FoodLog, JournalEntry } from '@/db/types'

export type ProteinGoalId = 'health' | 'active' | 'muscle' | 'cutting'

export interface ProteinGoal {
  id: ProteinGoalId
  label: string
  description: string
  gramsPerKg: number
}

/** Daily grams of protein per kg of bodyweight, from the ISSN position stand and Morton et al. (2018). */
export const PROTEIN_GOALS: ProteinGoal[] = [
  { id: 'health', label: 'Stay healthy', description: 'The minimum for adults who don’t train', gramsPerKg: 0.8 },
  { id: 'active', label: 'Train now and then', description: 'Supports recovery from regular exercise', gramsPerKg: 1.2 },
  { id: 'muscle', label: 'Build muscle', description: 'Where muscle gains level off for most people', gramsPerKg: 1.6 },
  { id: 'cutting', label: 'Lose fat, keep muscle', description: 'Higher intake protects muscle in a calorie deficit', gramsPerKg: 2.2 },
]

export const DEFAULT_PROTEIN_GOAL: ProteinGoalId = 'muscle'
export const MEALS_PER_DAY = 4

/** Saved in settings as `proteinTarget`. The weight is a fallback for when the journal has no weigh-in. */
export interface ProteinTarget {
  goal: ProteinGoalId
  bodyweightKg: number
}

export function getProteinGoal(id: ProteinGoalId): ProteinGoal {
  return PROTEIN_GOALS.find((goal) => goal.id === id) ?? PROTEIN_GOALS[2]
}

export function calculateDailyProtein(bodyweightKg: number, goalId: ProteinGoalId): number {
  return Math.round((bodyweightKg * getProteinGoal(goalId).gramsPerKg) / 5) * 5
}

export function latestBodyweightKg(entries: JournalEntry[]): number | undefined {
  return [...entries].sort((first, second) => second.date.localeCompare(first.date)).find((entry) => entry.bodyweightKg !== undefined)
    ?.bodyweightKg
}

/** The target follows the newest journal weigh-in, so it updates as bodyweight changes. */
export function dailyProteinTarget(target: ProteinTarget, entries: JournalEntry[]): number {
  return calculateDailyProtein(latestBodyweightKg(entries) ?? target.bodyweightKg, target.goal)
}

export function totalProtein(foods: FoodLog[] = []): number {
  return Math.round(foods.reduce((sum, food) => sum + (food.proteinG ?? 0), 0))
}
