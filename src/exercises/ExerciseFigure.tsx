import { t } from '@/i18n/translate'
import { THEMES } from '@/theme/themes'
import { readStoredTheme } from '@/theme/use-theme'

/** Figures are image files with their own tile: dark themes show the dark set, light themes the light set. */
function figureUrl(exerciseId: string): string {
  const folder = THEMES[readStoredTheme()].isLight ? 'light/' : ''
  return `/exercise-figures/${folder}${exerciseId}.svg`
}

/** The drawn start and end positions of an exercise, side by side. */
export function ExerciseFigure({ exerciseId, name }: { exerciseId: string; name: string }) {
  return (
    <figure className="flex w-full max-w-md flex-col gap-1.5 self-center">
      <img
        src={figureUrl(exerciseId)}
        alt={t('exercises.figure.alt', { name })}
        width={400}
        height={200}
        decoding="async"
        className="h-auto w-full"
      />
      <figcaption aria-hidden="true" className="grid grid-cols-2 text-center text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <span>{t('exercises.figure.start')}</span>
        <span>{t('exercises.figure.end')}</span>
      </figcaption>
    </figure>
  )
}
