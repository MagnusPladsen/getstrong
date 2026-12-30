import { t } from '@/i18n/translate'
import { hasMovingParts } from './exercise-figures'
import { FigureImage } from './FigureImage'
import { figureLayout } from './figure-url'

const CAPTION = 'text-center text-xs font-medium tracking-wide text-muted-foreground uppercase'

/**
 * The drawn start and end positions of an exercise with a line each for the bold outline (when a part is
 * picked out) and the two colours on the body. Side by side, or one above the other at full width when
 * the person lies or is stretched out: a long pose would stay small in half the width.
 */
export function ExerciseFigure({ exerciseId, name }: { exerciseId: string; name: string }) {
  const { isWide, tiles } = figureLayout(exerciseId)
  const alt = t('exercises.figure.alt', { name })
  return (
    <figure className="flex w-full max-w-md flex-col gap-1.5 self-center">
      {isWide ? (
        <>
          <FigureImage exerciseId={exerciseId} crop={tiles[0]} alt={alt} className="w-full" />
          <span aria-hidden="true" className={CAPTION}>
            {t('exercises.figure.start')}
          </span>
          <FigureImage exerciseId={exerciseId} crop={tiles[1]} className="w-full" />
          <span aria-hidden="true" className={CAPTION}>
            {t('exercises.figure.end')}
          </span>
        </>
      ) : (
        <>
          <FigureImage exerciseId={exerciseId} alt={alt} className="w-full" />
          <span aria-hidden="true" className={`grid grid-cols-2 ${CAPTION}`}>
            <span>{t('exercises.figure.start')}</span>
            <span>{t('exercises.figure.end')}</span>
          </span>
        </>
      )}
      <figcaption className="text-center text-xs text-pretty text-muted-foreground">
        {hasMovingParts(exerciseId) && <span className="block">{t('exercises.figure.moving')}</span>}
        <span className="block">{t('exercises.figure.muscles')}</span>
      </figcaption>
    </figure>
  )
}
