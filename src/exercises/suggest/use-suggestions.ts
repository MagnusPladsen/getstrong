import { useEffect, useState } from 'react'
import { exerciseRanks, getCommunityStats } from '@/community/community-stats'
import { db, type GetStrongDb } from '@/db/db'
import { hasExerciseFigure } from '@/exercises/exercise-figures'
import { getFavoriteIds } from '@/exercises/favorites-repo'
import { comparableName, loadHistorySummaryOnce } from './history-summary'
import { suggestExercises, type SuggestContext, type SuggestFit, type Suggestion } from './suggest'

/** What the picker is opened for, so it can suggest exercises that fit. */
export type PickerSuggest = {
  /** What is in the workout or template now, in order. */
  exerciseIds: readonly string[]
  /** The workout's or template's name. */
  name?: string
  templateId?: string
} & ({ kind: 'workout' | 'template' } | { kind: 'replace'; replaceExerciseId: string })

/** The settings row Start with help keeps. Read on its own here, so a change to its shape cannot break suggestions. */
const GUIDED_SETTING = 'guidedStart'
const LEVELS: Readonly<Record<string, 1 | 2 | 3>> = { beginner: 1, intermediate: 2, advanced: 3 }
/** What the single equipment choice of older versions stood for. */
const LEGACY_KIT: Readonly<Record<string, readonly string[]>> = { dumbbells: ['dumbbells', 'bench'], bodyweight: [] }

/** The level and kit from the stored Start with help answers. Anything missing or unreadable means "no limit". */
export function readGuidedFit(stored: unknown): SuggestFit {
  if (typeof stored !== 'object' || stored === null) return {}
  const { level, equipment } = stored as { level?: unknown; equipment?: unknown }
  const fit: SuggestFit = {}
  if (typeof level === 'string' && LEVELS[level]) fit.level = LEVELS[level]
  const chosen = typeof equipment === 'string' ? (equipment === 'gym' ? ['gym'] : LEGACY_KIT[equipment]) : Array.isArray(equipment) ? equipment.filter((entry): entry is string => typeof entry === 'string') : undefined
  if (chosen && !chosen.includes('gym')) fit.kit = new Set(chosen)
  return fit
}

function contextOf(suggest: PickerSuggest): SuggestContext {
  return suggest.kind === 'replace' ? { kind: 'replace', exerciseId: suggest.replaceExerciseId } : { kind: suggest.kind }
}

/** Reads what the rules need, each table once, and runs them. */
export async function loadSuggestions(database: GetStrongDb, suggest: PickerSuggest): Promise<Suggestion[]> {
  const [library, history, favoriteIds, guided, community] = await Promise.all([
    database.exercises.toArray(),
    loadHistorySummaryOnce(database),
    getFavoriteIds(database),
    database.settings.get(GUIDED_SETTING),
    getCommunityStats(database),
  ])
  return suggestExercises({
    context: contextOf(suggest),
    currentIds: suggest.exerciseIds,
    library,
    history,
    favoriteIds,
    name: comparableName(suggest.name),
    templateId: suggest.templateId,
    fit: readGuidedFit(guided?.value),
    popularRanks: exerciseRanks(community),
    hasFigure: hasExerciseFigure,
  })
}

const WARM_UP_DELAY_MS = 1500

/**
 * Runs the suggestions once ahead of time, a moment after a screen with the picker has loaded: the history
 * summary is then in memory and the rules have run once, so the first opening of the picker does not wait
 * for either. Skipped in tests, where each case sets up its own database.
 */
function warmUp(): void {
  if (import.meta.env.MODE === 'test' || typeof window === 'undefined') return
  window.setTimeout(() => void loadSuggestions(db, { kind: 'workout', exerciseIds: [] }).catch(() => undefined), WARM_UP_DELAY_MS)
}
warmUp()

/**
 * The suggestions for one opening of the picker: undefined while they load, then a list that stays as it is
 * until the picker is opened again. A failed read gives an empty list, so the picker still works.
 */
export function useSuggestions(suggest: PickerSuggest | undefined): Suggestion[] | undefined {
  const [suggestions, setSuggestions] = useState<Suggestion[]>()
  const key = suggest ? JSON.stringify([suggest.kind, suggest.exerciseIds, suggest.name, suggest.templateId, suggest.kind === 'replace' ? suggest.replaceExerciseId : '']) : undefined
  useEffect(() => {
    if (!suggest) return
    let isCurrent = true
    loadSuggestions(db, suggest)
      .then((loaded) => isCurrent && setSuggestions(loaded))
      .catch((error: unknown) => {
        console.error('Exercise suggestions failed to load', error)
        if (isCurrent) setSuggestions([])
      })
    return () => {
      isCurrent = false
    }
    // The key stands for everything in `suggest` that the rules read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return suggest ? suggestions : []
}
