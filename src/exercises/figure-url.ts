import { THEMES } from '@/theme/themes'
import { readStoredTheme } from '@/theme/use-theme'

/** Figures are image files with their own tile: dark themes show the dark set, light themes the light set. */
export function figureUrl(exerciseId: string): string {
  const folder = THEMES[readStoredTheme()].isLight ? 'light/' : ''
  return `/exercise-figures/${folder}${exerciseId}.svg`
}
