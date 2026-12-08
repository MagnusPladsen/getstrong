import { EllipsisVertical } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'

export interface OverflowMenuItem {
  label: string
  onSelect: () => void
}

interface OverflowMenuProps {
  label: string
  items: OverflowMenuItem[]
}

function useCloseOnOutsidePress(isOpen: boolean, dismiss: () => void, closeAndRefocus: () => void) {
  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isOpen) return
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) dismiss()
    }
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') closeAndRefocus()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, dismiss, closeAndRefocus])
  return containerRef
}

/** A ⋮ button that opens a small menu of actions, each a 44px touch target. */
function focusItem(menu: HTMLElement | null, offset: number) {
  const menuItems = [...(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
  const current = menuItems.indexOf(document.activeElement as HTMLButtonElement)
  menuItems.at((current + offset) % menuItems.length)?.focus()
}

export function OverflowMenu({ label, items }: OverflowMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const dismiss = useCallback(() => setIsOpen(false), [])
  const closeAndRefocus = useCallback(() => {
    setIsOpen(false)
    triggerRef.current?.focus()
  }, [])
  const containerRef = useCloseOnOutsidePress(isOpen, dismiss, closeAndRefocus)

  useEffect(() => {
    if (isOpen) menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
  }, [isOpen])

  function handleSelect(item: OverflowMenuItem) {
    setIsOpen(false)
    item.onSelect()
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowDown') focusItem(menuRef.current, 1)
    else if (event.key === 'ArrowUp') focusItem(menuRef.current, -1)
    else if (event.key === 'Tab') setIsOpen(false)
    else return
    if (event.key !== 'Tab') event.preventDefault()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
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
          ref={menuRef}
          role="menu"
          aria-label={label}
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-full z-20 flex min-w-44 flex-col rounded-lg border border-border bg-popover py-1 text-popover-foreground shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => handleSelect(item)}
              className="flex min-h-11 items-center px-4 text-left focus-visible:bg-muted focus-visible:outline-none"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
