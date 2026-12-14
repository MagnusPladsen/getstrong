import { TrendingDown, TrendingUp, Target } from 'lucide-react'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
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
  const params = { weight: kgToDisplay(weightKg, unit), unit }
  return isAssisted ? t('session.hint.weightAssisted', params) : t('session.hint.weight', params)
}

function describe(suggestion: Suggestion, unit: WeightUnit, isAssisted: boolean): string {
  const reps = suggestion.lastReps.join(', ')
  if (suggestion.kind === 'addReps') return t('session.hint.addReps', { reps })
  const weight = formatWeight(suggestion.weightKg, unit, isAssisted)
  switch (suggestion.kind) {
    case 'increase':
      return t('session.hint.increase', { reps, weight, target: suggestion.reps })
    case 'stay':
      return t(suggestion.isAtLimit ? 'session.hint.stayAtLimit' : 'session.hint.stay', { reps, weight })
    case 'deload':
      return t('session.hint.deload', { weight, target: suggestion.reps })
  }
}

const ICONS = { increase: TrendingUp, stay: Target, deload: TrendingDown, addReps: TrendingUp }

export function ProgressionHint({ suggestion, exercise, sessionExerciseId, unit }: ProgressionHintProps) {
  const Icon = ICONS[suggestion.kind]
  const canApply = suggestion.kind === 'increase' || suggestion.kind === 'deload'
  return (
    <div role="note" aria-label={t('session.hint.label')} className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <span className="flex-1">{describe(suggestion, unit, exercise.isAssisted === true)}</span>
      {canApply && (
        <button
          type="button"
          onClick={() => void applyTargetWeight(db, sessionExerciseId, suggestion.weightKg, suggestion.reps)}
          className="min-h-11 shrink-0 rounded-full border border-primary px-3 font-medium text-primary"
        >
          {t('session.hint.apply')}
        </button>
      )}
    </div>
  )
}
