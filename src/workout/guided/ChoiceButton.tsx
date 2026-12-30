import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ChoiceButtonProps {
  isSelected: boolean
  onSelect: () => void
  children: ReactNode
  /** A second, quieter line under the label. */
  hint?: string
  className?: string
}

/** A big tappable choice that stays pressed while it is chosen. Used for muscles, level, time and equipment. */
export function ChoiceButton({ isSelected, onSelect, children, hint, className }: ChoiceButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={cn(
        'flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-left font-semibold leading-tight active:bg-secondary',
        isSelected ? 'border-primary bg-primary/15' : 'border-border bg-card',
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="hyphens-auto">{children}</span>
        {hint && <span className="text-sm font-normal text-muted-foreground">{hint}</span>}
      </span>
      {isSelected && <Check aria-hidden="true" className="size-5 shrink-0 text-primary" strokeWidth={3} />}
    </button>
  )
}
