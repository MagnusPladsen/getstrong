import { CirclePlay } from 'lucide-react'
import { useState } from 'react'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { ExerciseInfoSheet } from './ExerciseInfoSheet'

/** `sm` is 36px tall inside a 44px tap area for list rows, `md` is 40px for cards, `lg` is 44px. */
export type HowToSize = 'sm' | 'md' | 'lg'

const SIZE_CLASS: Record<HowToSize, string> = {
  sm: 'h-9 gap-1.5 px-3 text-sm max-[359px]:px-2.5',
  md: 'h-10 gap-1.5 px-3 text-sm max-[359px]:px-2.5',
  lg: 'h-11 gap-2 px-4 text-sm',
}

interface HowToChipProps {
  exerciseName: string
  onOpen: () => void
  size?: HowToSize
  /** Always the short label. Without it the long one shows from 360px up. */
  isShort?: boolean
  className?: string
}

/**
 * The button that opens the how-to sheet. It is the one accent-tinted chip wherever an exercise is shown,
 * so it stands out from the quiet chips around it. The text is body colour, never accent on accent.
 */
export function HowToChip({ exerciseName, onOpen, size = 'md', isShort = false, className }: HowToChipProps) {
  return (
    <button
      type="button"
      data-how-to
      aria-label={t('exercises.info.howToLabel', { name: exerciseName })}
      aria-haspopup="dialog"
      onClick={onOpen}
      className={cn('group flex min-h-11 shrink-0 items-center', className)}
    >
      <span
        className={cn(
          'flex items-center rounded-full border border-primary/70 bg-primary/15 font-semibold whitespace-nowrap text-foreground group-active:bg-primary/30',
          SIZE_CLASS[size],
        )}
      >
        {/* In a list row on a narrow phone the words alone say it, and the name keeps its room. */}
        <CirclePlay aria-hidden="true" className={cn('size-4 shrink-0', size === 'sm' && 'max-[359px]:hidden')} />
        {isShort ? (
          t('exercises.info.howTo')
        ) : (
          <>
            <span className="min-[360px]:hidden">{t('exercises.info.howTo')}</span>
            <span className="max-[359px]:hidden">{t('exercises.info.tabHowTo')}</span>
          </>
        )}
      </span>
    </button>
  )
}

/** The sheet renders in a portal, but React still bubbles its events here: keep taps and drags inside it away from a swipeable or sortable row. */
function stopBubbling(event: { stopPropagation: () => void }) {
  event.stopPropagation()
}

interface HowToButtonProps extends Omit<HowToChipProps, 'exerciseName' | 'onOpen'> {
  exercise: Exercise
}

/** The how-to chip together with the sheet it opens. */
export function HowToButton({ exercise, ...chipProps }: HowToButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <HowToChip exerciseName={exercise.name} onOpen={() => setIsOpen(true)} {...chipProps} />
      {isOpen && (
        <div className="contents" onClick={stopBubbling} onPointerDown={stopBubbling} onPointerMove={stopBubbling} onPointerUp={stopBubbling}>
          <ExerciseInfoSheet exercise={exercise} initialTab="howTo" onClose={() => setIsOpen(false)} />
        </div>
      )}
    </>
  )
}
