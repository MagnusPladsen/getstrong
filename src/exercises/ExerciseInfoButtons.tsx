import { BicepsFlexed } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { ExerciseInfoSheet, type ExerciseInfoTab } from './ExerciseInfoSheet'
import { HowToChip } from './HowToButton'

interface ExerciseInfoButtonsProps {
  exercise: Exercise
  className?: string
  /** `sm` is 40px tall for tight cards, `md` is 44px. */
  size?: 'sm' | 'md'
  /** Quiet chips that belong between "How to do it" and "Muscles", such as the rest time. */
  children?: ReactNode
  /** The open tab, when the screen around the buttons can open the sheet too. Leave out to let the buttons keep it. */
  openTab?: ExerciseInfoTab
  onOpenTabChange?: (tab: ExerciseInfoTab | undefined) => void
}

const SIZE_CLASS = {
  sm: 'relative h-10 gap-1.5 px-2.5 text-sm max-[359px]:px-2 after:absolute after:inset-x-0 after:-inset-y-0.5',
  md: 'h-11 gap-2 px-4 text-sm',
}

/** The sheet renders in a portal, but React still bubbles its events here: keep taps and drags inside it away from a swipeable or sortable card. */
function stopBubbling(event: { stopPropagation: () => void }) {
  event.stopPropagation()
}

/** "How to do it" first and strongest, then "Muscles": both open the exercise info sheet without leaving the screen. */
export function ExerciseInfoButtons({ exercise, className, size = 'sm', children, openTab: controlledTab, onOpenTabChange }: ExerciseInfoButtonsProps) {
  const [ownTab, setOwnTab] = useState<ExerciseInfoTab | undefined>()
  const openTab = onOpenTabChange ? controlledTab : ownTab
  const setOpenTab = onOpenTabChange ?? setOwnTab
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <HowToChip exerciseName={exercise.name} size={size === 'sm' ? 'md' : 'lg'} onOpen={() => setOpenTab('howTo')} />
      {children}
      <button
        type="button"
        aria-label={t('exercises.info.musclesLabel', { name: exercise.name })}
        aria-haspopup="dialog"
        onClick={() => setOpenTab('muscles')}
        className={cn(
          'flex shrink-0 items-center rounded-full border border-border bg-secondary font-medium whitespace-nowrap text-secondary-foreground active:bg-muted',
          SIZE_CLASS[size],
        )}
      >
        <BicepsFlexed aria-hidden="true" className={cn('size-4 shrink-0 text-muted-foreground', size === 'sm' && 'max-[359px]:hidden')} />
        {t('exercises.info.muscles')}
      </button>
      {openTab && (
        <div className="contents" onClick={stopBubbling} onPointerDown={stopBubbling} onPointerMove={stopBubbling} onPointerUp={stopBubbling}>
          <ExerciseInfoSheet exercise={exercise} initialTab={openTab} onClose={() => setOpenTab(undefined)} />
        </div>
      )}
    </div>
  )
}
