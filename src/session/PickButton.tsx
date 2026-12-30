import { ArrowLeftRight, Plus } from 'lucide-react'
import type { Exercise } from '@/db/types'
import { t } from '@/i18n/translate'

/** What a pick in the exercise picker does: add the exercise, or put it in the place of another one. */
export type PickAction = 'add' | 'replace'

const PICK_LABEL_KEYS = { add: 'session.picker.addLabel', replace: 'session.picker.replaceLabel' } as const

interface PickButtonProps {
  exercise: Exercise
  action: PickAction
  onPick: (exercise: Exercise) => void
}

/** The quiet round button at the end of a picker row. It does what a tap on the row does, and shows that this is where an exercise is added. */
export function PickButton({ exercise, action, onPick }: PickButtonProps) {
  const Icon = action === 'replace' ? ArrowLeftRight : Plus
  return (
    <button
      type="button"
      data-pick-button
      aria-label={t(PICK_LABEL_KEYS[action], { name: exercise.name })}
      onClick={() => onPick(exercise)}
      className="group flex size-11 shrink-0 items-center justify-center"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-primary group-active:bg-primary/30">
        <Icon aria-hidden="true" className="size-[1.125rem]" strokeWidth={2.25} />
      </span>
    </button>
  )
}
