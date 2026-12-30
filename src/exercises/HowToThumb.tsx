import { Play } from 'lucide-react'
import { useState } from 'react'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { ExerciseInfoSheet } from './ExerciseInfoSheet'
import { ExerciseThumb } from './ExerciseThumb'
import { markPictureHintSeen } from './picture-hint-seen'

interface HowToThumbProps {
  exercise: Exercise
  /** Opens the sheet when the screen around the picture owns it. Leave out to let the picture keep its own sheet. */
  onOpen?: (exercise: Exercise) => void
  /** Layout of the button around the picture: the room beside it and how it sits in the row. */
  className?: string
  /** The colour behind the row, so the badge is cut out of the picture cleanly. */
  badgeRingClassName?: string
}

/** The sheet renders in a portal, but React still bubbles its events here: keep taps and drags inside it away from a swipeable or sortable row. */
function stopBubbling(event: { stopPropagation: () => void }) {
  event.stopPropagation()
}

/**
 * The exercise picture as the how-to button of a list row: an accent ring and a play badge say it can be tapped.
 * Only for an exercise that has something to show (`hasHowToContent`); the others get a plain `ExerciseThumb`.
 */
export function HowToThumb({ exercise, onOpen, className, badgeRingClassName = 'ring-background' }: HowToThumbProps) {
  const [isOpen, setIsOpen] = useState(false)
  function handleOpen() {
    markPictureHintSeen()
    if (onOpen) onOpen(exercise)
    else setIsOpen(true)
  }
  return (
    <>
      <button
        type="button"
        data-how-to
        aria-label={t('exercises.info.howToLabel', { name: exercise.name })}
        aria-haspopup="dialog"
        onClick={handleOpen}
        className={cn('group flex min-h-11 shrink-0 items-center pr-3', className)}
      >
        <span className="relative block group-active:opacity-70">
          <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} />
          {/* The ring is drawn inside the picture's edge, so a row that clips its content cannot cut it. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-primary/80 ring-inset" />
          <span
            aria-hidden="true"
            className={cn('absolute -right-1 -bottom-1 flex size-[1.125rem] items-center justify-center rounded-full bg-primary text-primary-foreground ring-2', badgeRingClassName)}
          >
            <Play className="size-2 translate-x-px fill-current" />
          </span>
        </span>
      </button>
      {isOpen && (
        <div className="contents" onClick={stopBubbling} onPointerDown={stopBubbling} onPointerMove={stopBubbling} onPointerUp={stopBubbling}>
          <ExerciseInfoSheet exercise={exercise} initialTab="howTo" onClose={() => setIsOpen(false)} />
        </div>
      )}
    </>
  )
}
