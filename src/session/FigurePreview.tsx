import { X } from 'lucide-react'
import { FigureImage } from '@/exercises/FigureImage'
import { figureLayout } from '@/exercises/figure-url'
import { setFigurePreviewHidden } from '@/exercises/figure-preview-setting'
import { t } from '@/i18n/translate'

interface FigurePreviewProps {
  exerciseId: string
  exerciseName: string
  onOpen: () => void
  /** The cross. Left out, it hides the drawing on every exercise for good. */
  onHide?: () => void
}

/**
 * The start and end drawing, small, on the exercise you are on. Tap it for the full how-to; the cross hides it for good.
 * A wide figure (a person lying or stretched out) shows its end pose alone: one wide tile is the size of the
 * two square ones, so the card keeps its height and the person is twice as large as it would be in a pair.
 * A phone narrower than 360px is also short, so there the sets keep the room and the chip leads to the drawing.
 */
export function FigurePreview({ exerciseId, exerciseName, onOpen, onHide = () => setFigurePreviewHidden(true) }: FigurePreviewProps) {
  const { isWide, tiles } = figureLayout(exerciseId)
  return (
    <div className="relative flex justify-center max-[359px]:hidden">
      {/* Pointer shortcut only: the "How to do it" chip above opens the same sheet for keyboards and screen readers. */}
      <button type="button" data-figure-preview tabIndex={-1} aria-hidden="true" onClick={onOpen} className="overflow-hidden rounded-xl active:opacity-80">
        <FigureImage exerciseId={exerciseId} crop={isWide ? tiles[1] : undefined} className="w-48" />
      </button>
      <button
        type="button"
        aria-label={t('session.figurePreview.hide', { name: exerciseName })}
        onClick={onHide}
        className="absolute top-0 right-0 flex size-11 items-start justify-end text-muted-foreground"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary active:bg-muted">
          <X aria-hidden="true" className="size-4" />
        </span>
      </button>
    </div>
  )
}
