import { getLocale } from '@/i18n/locale-store'
import type { Locale } from '@/i18n/locales'
import adviceById from './exercise-advice.json'
import nbTips from './exercise-advice.nb.json'
import plTips from './exercise-advice.pl.json'

export interface ExerciseAdvice {
  spotter?: boolean
  advanced?: boolean
  tips?: string[]
}

const ADVICE: Record<string, ExerciseAdvice> = adviceById
const TRANSLATED_TIPS: Readonly<Partial<Record<Locale, Record<string, string[]>>>> = { nb: nbTips, pl: plTips }

/** Safety advice for a built-in exercise in the active language, or undefined when there is nothing to add. */
export function getExerciseAdvice(exerciseId: string): ExerciseAdvice | undefined {
  const advice = ADVICE[exerciseId]
  const tips = TRANSLATED_TIPS[getLocale()]?.[exerciseId]
  return advice && tips ? { ...advice, tips } : advice
}
