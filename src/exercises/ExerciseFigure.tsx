import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

/** A collapsed "View" button that reveals the start and end positions of an exercise. */
export function ExerciseFigure({ exerciseId, name }: { exerciseId: string; name: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const Chevron = isOpen ? ChevronUp : ChevronDown
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex min-h-11 items-center justify-center gap-2 self-start rounded-lg border border-border px-4 font-medium"
      >
        {isOpen ? 'Hide figure' : 'View figure'}
        <Chevron aria-hidden="true" className="size-4" />
      </button>
      {isOpen && (
        <figure className="flex flex-col gap-1">
          <img
            src={`/exercise-figures/${exerciseId}.svg`}
            alt={`${name}: start and end position`}
            width={400}
            height={200}
            className="h-auto w-full max-w-md"
          />
          <figcaption className="grid max-w-md grid-cols-2 text-center text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <span>Start</span>
            <span>End</span>
          </figcaption>
        </figure>
      )}
    </div>
  )
}
