import { EllipsisVertical } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export interface OverflowMenuItem {
  label: string
  onSelect: () => void
}

interface OverflowMenuProps {
  label: string
  items: OverflowMenuItem[]
}

function useCloseOnOutsidePress(isOpen: boolean, close: () => void) {
  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isOpen) return
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) close()
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, close])
  return containerRef
}

/** A ⋮ button that opens a small menu of actions, each a 44px touch target. */
export function OverflowMenu({ label, items }: OverflowMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useCloseOnOutsidePress(isOpen, () => setIsOpen(false))

  function handleSelect(item: OverflowMenuItem) {
    setIsOpen(false)
    item.onSelect()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
        className="flex size-11 items-center justify-center rounded-lg text-muted-foreground"
      >
        <EllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      {isOpen && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full z-20 flex min-w-44 flex-col rounded-lg border border-border bg-popover py-1 text-popover-foreground shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => handleSelect(item)}
              className="flex min-h-11 items-center px-4 text-left"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
