import { BicepsFlexed, BookOpen, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { ExerciseInfoSheet, type ExerciseInfoTab } from './ExerciseInfoSheet'

interface ExerciseInfoButtonsProps {
  exercise: Exercise
  className?: string
  /** `sm` is 40px tall for tight cards, `md` is 44px. */
  size?: 'sm' | 'md'
}

const SIZE_CLASS = {
  sm: 'min-h-10 gap-1.5 px-3 text-sm',
  md: 'min-h-11 gap-2 px-4 text-sm',
}

interface InfoButtonProps {
  icon: LucideIcon
  label: string
  accessibleName: string
  sizeClass: string
  onOpen: () => void
}

function InfoButton({ icon: Icon, label, accessibleName, sizeClass, onOpen }: InfoButtonProps) {
  return (
    <button
      type="button"
      aria-label={accessibleName}
      aria-haspopup="dialog"
      onClick={onOpen}
      className={cn(
        'flex shrink-0 items-center rounded-full border border-border bg-secondary font-medium whitespace-nowrap text-secondary-foreground active:bg-muted',
        sizeClass,
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
      {label}
    </button>
  )
}

/** The sheet renders in a portal, but React still bubbles its events here: keep taps and drags inside it away from a swipeable or sortable card. */
function stopBubbling(event: { stopPropagation: () => void }) {
  event.stopPropagation()
}

/** Two labelled buttons, "How to" and "Muscles", that open the exercise info sheet without leaving the screen. */
export function ExerciseInfoButtons({ exercise, className, size = 'sm' }: ExerciseInfoButtonsProps) {
  const [openTab, setOpenTab] = useState<ExerciseInfoTab | undefined>()
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <InfoButton
        icon={BookOpen}
        label={t('exercises.info.howTo')}
        accessibleName={t('exercises.info.howToLabel', { name: exercise.name })}
        sizeClass={SIZE_CLASS[size]}
        onOpen={() => setOpenTab('howTo')}
      />
      <InfoButton
        icon={BicepsFlexed}
        label={t('exercises.info.muscles')}
        accessibleName={t('exercises.info.musclesLabel', { name: exercise.name })}
        sizeClass={SIZE_CLASS[size]}
        onOpen={() => setOpenTab('muscles')}
      />
      {openTab && (
        <div className="contents" onClick={stopBubbling} onPointerDown={stopBubbling} onPointerMove={stopBubbling} onPointerUp={stopBubbling}>
          <ExerciseInfoSheet exercise={exercise} initialTab={openTab} onClose={() => setOpenTab(undefined)} />
        </div>
      )}
    </div>
  )
}
