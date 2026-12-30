import { X } from 'lucide-react'
import { figureUrl } from '@/exercises/figure-url'
import { setFigurePreviewHidden } from '@/exercises/figure-preview-setting'
import { t } from '@/i18n/translate'

interface FigurePreviewProps {
  exerciseId: string
  exerciseName: string
  onOpen: () => void
}

/**
 * The start and end drawing, small, on the exercise you are on. Tap it for the full how-to; the cross hides it for good.
 * A phone narrower than 360px is also short, so there the sets keep the room and the chip leads to the drawing.
 */
export function FigurePreview({ exerciseId, exerciseName, onOpen }: FigurePreviewProps) {
  return (
    <div className="relative flex justify-center max-[359px]:hidden">
      {/* Pointer shortcut only: the "How to do it" chip above opens the same sheet for keyboards and screen readers. */}
      <button type="button" data-figure-preview tabIndex={-1} aria-hidden="true" onClick={onOpen} className="overflow-hidden rounded-xl active:opacity-80">
        <img src={figureUrl(exerciseId)} alt="" width={192} height={96} decoding="async" className="h-24 w-48" />
      </button>
      <button
        type="button"
        aria-label={t('session.figurePreview.hide', { name: exerciseName })}
        onClick={() => setFigurePreviewHidden(true)}
        className="absolute top-0 right-0 flex size-11 items-start justify-end text-muted-foreground"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary active:bg-muted">
          <X aria-hidden="true" className="size-4" />
        </span>
      </button>
    </div>
  )
}
