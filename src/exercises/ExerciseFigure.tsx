import { t } from '@/i18n/translate'
import { hasMovingParts } from './exercise-figures'
import { figureUrl } from './figure-url'

/** The drawn start and end positions of an exercise, side by side, with a line each for the bold outline (when a part is picked out) and the two greens on the body. */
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
      <p className="text-center text-xs text-pretty text-muted-foreground">
        {hasMovingParts(exerciseId) && <span className="block">{t('exercises.figure.moving')}</span>}
        <span className="block">{t('exercises.figure.muscles')}</span>
      </p>
    </figure>
  )
}
