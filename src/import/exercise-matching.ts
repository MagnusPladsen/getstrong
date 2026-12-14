import type { Exercise } from '@/db/types'
import { EXERCISE_ALIASES } from './exercise-aliases'
import type { EnglishExerciseNames } from './english-exercise-names'

/** sure: link without asking. likely: preselect but ask the person to check. none: nothing close. */
export type MatchConfidence = 'sure' | 'likely' | 'none'

export interface ExerciseMatch {
  exerciseId?: string
  confidence: MatchConfidence
  /** Exercises ordered from most to least similar, for the person to pick from. */
  candidateIds: string[]
}

const LIKELY_SCORE = 0.6
const LIKELY_LEAD = 0.1
const CANDIDATE_COUNT = 8
const WORD_SYNONYMS: Readonly<Record<string, string>> = {
  dumbbells: 'dumbbell',
  kettlebells: 'kettlebell',
  biceps: 'bicep',
  triceps: 'tricep',
  flyes: 'fly',
  flys: 'fly',
  pullups: 'pullup',
  pushups: 'pushup',
  curls: 'curl',
  rows: 'row',
  raises: 'raise',
  extensions: 'extension',
  lunges: 'lunge',
  ez: 'ez',
  bodyweight: 'bodyweight',
  military: 'overhead',
}
const EQUIPMENT_WORDS: Readonly<Record<string, string>> = {
  'body only': 'bodyweight',
  'e-z curl bar': 'ez',
  kettlebells: 'kettlebell',
}

export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function words(text: string): Set<string> {
  return new Set(normalizeName(text).split(' ').filter(Boolean).map((word) => WORD_SYNONYMS[word] ?? word))
}

/** Built-in exercises are stored in the app language; imports compare against their English name first. */
function matchNames(exercise: Exercise, englishNames: EnglishExerciseNames): string[] {
  const english = exercise.isCustom ? undefined : englishNames.get(exercise.id)
  return english && english !== exercise.name ? [english, exercise.name] : [exercise.name]
}

function exerciseWords(exercise: Exercise, englishNames: EnglishExerciseNames): Set<string> {
  const equipment = EQUIPMENT_WORDS[exercise.equipment] ?? exercise.equipment
  return new Set([...words(matchNames(exercise, englishNames)[0]), ...(equipment === 'other' ? [] : words(equipment))])
}

/** Dice overlap of the two word sets, 0 to 1. */
function similarity(first: Set<string>, second: Set<string>): number {
  if (first.size === 0 || second.size === 0) return 0
  const shared = [...first].filter((word) => second.has(word)).length
  return (2 * shared) / (first.size + second.size)
}

const ALIASES_BY_NAME = new Map(Object.entries(EXERCISE_ALIASES).map(([alias, target]) => [normalizeName(alias), normalizeName(target)]))

function findByName(exercises: Exercise[], name: string, englishNames: EnglishExerciseNames): Exercise | undefined {
  return exercises.find((exercise) => matchNames(exercise, englishNames).some((candidate) => normalizeName(candidate) === name))
}

/** "Bench Press (Barbell)" also reads as "Barbell Bench Press". */
function nameVariants(importedName: string): string[] {
  const match = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(importedName)
  return (match ? [importedName, `${match[2]} ${match[1]}`] : [importedName]).map(normalizeName)
}

function findSure(importedName: string, appExercises: Exercise[], customExercises: Exercise[], englishNames: EnglishExerciseNames): Exercise | undefined {
  const alias = ALIASES_BY_NAME.get(normalizeName(importedName))
  const aliased = alias ? findByName(appExercises, alias, englishNames) : undefined
  if (aliased) return aliased
  for (const variant of nameVariants(importedName)) {
    const found = findByName(appExercises, variant, englishNames) ?? findByName(customExercises, variant, englishNames)
    if (found) return found
  }
  return undefined
}

function rankBySimilarity(importedName: string, exercises: Exercise[], englishNames: EnglishExerciseNames): { exercise: Exercise; score: number }[] {
  const importedWords = words(importedName)
  return exercises
    .map((exercise) => ({ exercise, score: similarity(importedWords, exerciseWords(exercise, englishNames)) }))
    .filter(({ score }) => score > 0)
    .sort((first, second) => second.score - first.score)
}

/**
 * Finds the GetStrong exercise an imported exercise name most likely means; app exercises win over custom ones.
 * Pass the English names of built-in exercises so matching works whatever language the app is in.
 */
export function matchExercise(importedName: string, exercises: Exercise[], englishNames: EnglishExerciseNames = new Map()): ExerciseMatch {
  const active = exercises.filter((exercise) => !exercise.archived)
  const appExercises = active.filter((exercise) => !exercise.isCustom)
  const customExercises = active.filter((exercise) => exercise.isCustom)
  const ranked = rankBySimilarity(importedName, active, englishNames)
  const candidateIds = ranked.slice(0, CANDIDATE_COUNT).map(({ exercise }) => exercise.id)
  const sure = findSure(importedName, appExercises, customExercises, englishNames)
  if (sure) return { exerciseId: sure.id, confidence: 'sure', candidateIds: [sure.id, ...candidateIds.filter((id) => id !== sure.id)] }
  const [best, runnerUp] = ranked
  const isLikely = best && best.score >= LIKELY_SCORE && best.score - (runnerUp?.score ?? 0) >= LIKELY_LEAD
  return isLikely ? { exerciseId: best.exercise.id, confidence: 'likely', candidateIds } : { confidence: 'none', candidateIds }
}
