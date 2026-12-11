import { TrendingDown, TrendingUp, Target } from 'lucide-react'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { kgToDisplay, type WeightUnit } from '@/lib/units'
import type { Suggestion } from './progression'
import { applyTargetWeight } from './session-repo'

interface ProgressionHintProps {
  suggestion: Suggestion
  exercise: Exercise
  sessionExerciseId: string
  unit: WeightUnit
}

function formatWeight(weightKg: number, unit: WeightUnit, isAssisted: boolean): string {
  return `${kgToDisplay(weightKg, unit)} ${unit}${isAssisted ? ' assistance' : ''}`
}

function describe(suggestion: Suggestion, unit: WeightUnit, isAssisted: boolean): string {
  const lastReps = suggestion.lastReps.join(', ')
  switch (suggestion.kind) {
    case 'increase':
      return `Last time you hit ${lastReps} reps. Try ${formatWeight(suggestion.weightKg, unit, isAssisted)} × ${suggestion.reps}.`
    case 'stay':
      if (suggestion.isAtLimit) {
        return `You hit ${lastReps} at ${formatWeight(suggestion.weightKg, unit, isAssisted)}, but at your limit. Stay there until it feels easier.`
      }
      return `Last time ${formatWeight(suggestion.weightKg, unit, isAssisted)} × ${lastReps}. Stay there and beat those reps.`
    case 'deload':
      return `Two tough sessions in a row. Drop to ${formatWeight(suggestion.weightKg, unit, isAssisted)} × ${suggestion.reps} and build back up.`
    case 'addReps':
      return `Last time ${lastReps} reps. Add a rep per set, or add weight.`
  }
}

const ICONS = { increase: TrendingUp, stay: Target, deload: TrendingDown, addReps: TrendingUp }

export function ProgressionHint({ suggestion, exercise, sessionExerciseId, unit }: ProgressionHintProps) {
  const Icon = ICONS[suggestion.kind]
  const canApply = suggestion.kind === 'increase' || suggestion.kind === 'deload'
  return (
    <div role="note" aria-label="Suggestion" className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <span className="flex-1">{describe(suggestion, unit, exercise.isAssisted === true)}</span>
      {canApply && (
        <button
          type="button"
          onClick={() => void applyTargetWeight(db, sessionExerciseId, suggestion.weightKg, suggestion.reps)}
          className="min-h-11 shrink-0 rounded-full border border-primary px-3 font-medium text-primary"
        >
          Apply
        </button>
      )}
    </div>
  )
}
