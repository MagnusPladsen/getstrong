import { EllipsisVertical } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'
import { ActionSheet } from './ActionSheet'

export interface OverflowMenuItem {
  label: string
  onSelect: () => void
  /** Red text for an action that removes something. */
  isDestructive?: boolean
}

/** Phones and tablets: a finger is the main pointer. jsdom and old browsers without `matchMedia` count as desktop. */
function isTouchFirstDevice(): boolean {
  return window.matchMedia?.('(pointer: coarse)').matches ?? false
}

interface OverflowMenuProps {
  /** Accessible name of the ⋮ button and the menu. */
  label: string
  items: OverflowMenuItem[]
  /** Short heading for the sheet on touch screens. Falls back to `label`. */
  title?: string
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

function focusItem(menu: HTMLElement | null, offset: number) {
  const menuItems = [...(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
  const current = menuItems.indexOf(document.activeElement as HTMLButtonElement)
  menuItems.at((current + offset) % menuItems.length)?.focus()
}

/**
 * A ⋮ button that opens a short list of actions. With a mouse it is a small dropdown with arrow-key
 * support; on touch screens it is a sheet at the bottom of the screen, within reach of the thumb.
 */
export function OverflowMenu({ label, items, title }: OverflowMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSheet, setIsSheet] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const dismiss = useCallback(() => setIsOpen(false), [])
  const closeAndRefocus = useCallback(() => {
    setIsOpen(false)
    triggerRef.current?.focus()
  }, [])
  const containerRef = useCloseOnOutsidePress(isOpen && !isSheet, dismiss, closeAndRefocus)

  useEffect(() => {
    if (isOpen && !isSheet) menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
  }, [isOpen, isSheet])

  function handleToggle() {
    setIsSheet(isTouchFirstDevice())
    setIsOpen((wasOpen) => !wasOpen)
  }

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
        onClick={handleToggle}
        className="flex size-11 items-center justify-center rounded-lg text-muted-foreground active:bg-secondary"
      >
        <EllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      {isOpen && isSheet && <ActionSheet title={title ?? label} groups={[items]} onClose={dismiss} />}
      {isOpen && !isSheet && (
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
              className={cn('flex min-h-11 items-center px-4 text-left focus-visible:bg-muted focus-visible:outline-none', item.isDestructive && 'text-destructive')}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
