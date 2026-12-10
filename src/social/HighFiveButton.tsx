import { Hand } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HighFiveButtonProps {
  isGiven: boolean
  label: string
  onToggle: () => void
  /** Icon only, for tight rows; the accessible name still says what it does. */
  isCompact?: boolean
}

/** A toggle to high-five one workout or milestone. */
export function HighFiveButton({ isGiven, label, onToggle, isCompact = false }: HighFiveButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isGiven}
      aria-label={isGiven ? `Take back high-five for ${label}` : `High-five ${label}`}
      onClick={onToggle}
      className={cn(
        'flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-full border px-3 text-sm font-medium transition-colors duration-150',
        isGiven ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground hover:bg-secondary',
      )}
    >
      <Hand aria-hidden="true" className={cn('size-4', isGiven && 'fill-primary/30')} />
      {!isCompact && (isGiven ? 'High-fived' : 'High-five')}
    </button>
  )
}
