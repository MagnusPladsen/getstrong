import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { dismissToast } from '@/lib/toast'
import { cn } from '@/lib/utils'

const DRAG_START_PX = 6
const DISMISS_PX = 120
const DISMISS_FRACTION = 0.3
const FLICK_PX_PER_MS = 0.5
const SETTLE_MS = 200
/** What Tab can land on inside a sheet. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]'

let openSheetCount = 0

function lockPageScroll(): () => void {
  openSheetCount += 1
  document.documentElement.style.overflow = 'hidden'
  return () => {
    openSheetCount -= 1
    if (openSheetCount === 0) document.documentElement.style.overflow = ''
  }
}

/**
 * True when a pull down that starts here belongs to the content: something scrolled away from its top,
 * a slider, or a drag handle (anything with `touch-action: none`).
 */
function belongsToContent(target: EventTarget | null, panel: HTMLElement): boolean {
  let node = target instanceof HTMLElement ? target : null
  while (node && node !== panel) {
    if (node.scrollHeight > node.clientHeight && node.scrollTop > 0) return true
    if (node instanceof HTMLInputElement && node.type === 'range') return true
    if (getComputedStyle(node).touchAction === 'none') return true
    node = node.parentElement
  }
  return panel.scrollTop > 0
}

interface DragToDismissOptions {
  panelRef: React.RefObject<HTMLDivElement | null>
  backdropRef: React.RefObject<HTMLDivElement | null>
  onDismiss: () => void
  isEnabled: boolean
}

function useDragToDismiss({ panelRef, backdropRef, onDismiss, isEnabled }: DragToDismissOptions) {
  const onDismissRef = useRef(onDismiss)
  useEffect(() => {
    onDismissRef.current = onDismiss
  })

  useEffect(() => {
    const panel = panelRef.current
    if (!panel || !isEnabled) return
    let start: { x: number; y: number; time: number; canDrag: boolean } | undefined
    let isDragging = false
    let offset = 0

    function paint(nextOffset: number, isAnimated: boolean) {
      if (!panel) return
      offset = nextOffset
      panel.style.transition = isAnimated ? `transform ${SETTLE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : 'none'
      panel.style.transform = nextOffset === 0 ? '' : `translate3d(0, ${nextOffset}px, 0)`
      const backdrop = backdropRef.current
      if (!backdrop) return
      backdrop.style.transition = isAnimated ? `background-color ${SETTLE_MS}ms ease-out` : 'none'
      const fade = Math.max(0, 1 - nextOffset / Math.max(1, panel.offsetHeight))
      backdrop.style.backgroundColor = nextOffset === 0 ? '' : `rgb(0 0 0 / ${(0.6 * fade).toFixed(3)})`
    }

    function handleTouchStart(event: TouchEvent) {
      const touch = event.touches[0]
      if (!touch || event.touches.length > 1 || !panel) return
      start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp, canDrag: !belongsToContent(event.target, panel) }
      isDragging = false
    }

    function handleTouchMove(event: TouchEvent) {
      const touch = event.touches[0]
      if (!start || !touch || !start.canDrag) return
      const deltaY = touch.clientY - start.y
      const deltaX = touch.clientX - start.x
      if (!isDragging) {
        if (Math.abs(deltaY) < DRAG_START_PX && Math.abs(deltaX) < DRAG_START_PX) return
        if (deltaY <= 0 || Math.abs(deltaX) > Math.abs(deltaY)) {
          start.canDrag = false
          return
        }
        isDragging = true
      }
      if (event.cancelable) event.preventDefault()
      paint(Math.max(0, deltaY), false)
    }

    function handleTouchEnd(event: TouchEvent) {
      if (!start || !isDragging || !panel) {
        start = undefined
        return
      }
      const velocity = offset / Math.max(1, event.timeStamp - start.time)
      const isDismissed = offset > Math.min(DISMISS_PX, panel.offsetHeight * DISMISS_FRACTION) || (velocity > FLICK_PX_PER_MS && offset > 40)
      start = undefined
      isDragging = false
      if (!isDismissed) return paint(0, true)
      paint(panel.offsetHeight + 40, true)
      setTimeout(() => onDismissRef.current(), SETTLE_MS - 20)
    }

    panel.addEventListener('touchstart', handleTouchStart, { passive: true })
    panel.addEventListener('touchmove', handleTouchMove, { passive: false })
    panel.addEventListener('touchend', handleTouchEnd)
    panel.addEventListener('touchcancel', handleTouchEnd)
    return () => {
      panel.removeEventListener('touchstart', handleTouchStart)
      panel.removeEventListener('touchmove', handleTouchMove)
      panel.removeEventListener('touchend', handleTouchEnd)
      panel.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [panelRef, backdropRef, isEnabled])
}

interface BottomSheetProps {
  onClose: () => void
  children: ReactNode
  /** Shown as the sheet's heading and used as its accessible name. */
  title?: string
  ariaLabel?: string
  labelledBy?: string
  describedBy?: string
  role?: 'dialog' | 'alertdialog'
  /** Classes for the panel, e.g. a different gap. */
  className?: string
  /** Set false when closing must be a clear choice (the backdrop, Escape and a pull down do nothing). */
  isDismissable?: boolean
  /**
   * Called for Escape in place of `onClose`, also when the sheet is not dismissable: for a sheet that
   * asks before it closes. Like every Escape here, it only fires while this sheet is the one on top.
   */
  onEscape?: () => void
}

/** True when `panel` is the dialog on top: the last one in the page, as each new one is added after the others. */
function isTopDialog(panel: HTMLElement | null): boolean {
  const dialogs = document.querySelectorAll('[aria-modal="true"]')
  return panel !== null && dialogs[dialogs.length - 1] === panel
}

/**
 * A panel that slides up from the bottom edge on phones and sits centred on wide screens.
 * Pull it down, tap outside it or press Escape to close. With several sheets open, Escape closes
 * only the one on top. It renders into `document.body`, so it is never trapped inside a transformed
 * or clipped parent.
 */
export function BottomSheet({
  onClose,
  children,
  title,
  ariaLabel,
  labelledBy,
  describedBy,
  role = 'dialog',
  className,
  isDismissable = true,
  onEscape,
}: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const onEscapeRef = useRef(onEscape)
  useEffect(() => {
    onCloseRef.current = onClose
    onEscapeRef.current = onEscape
  })
  useDragToDismiss({ panelRef, backdropRef, onDismiss: onClose, isEnabled: isDismissable })

  useEffect(() => lockPageScroll(), [])

  // A toast still showing would sit on top of the sheet's lower buttons.
  useEffect(() => dismissToast(), [])

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const panel = panelRef.current
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true })
    return () => {
      // An action picked in the sheet may already have put the cursor somewhere (a field it just opened): leave it there.
      const active = document.activeElement
      const isFocusClaimed = active !== null && active !== document.body && !panel?.contains(active)
      if (isFocusClaimed) return
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus({ preventScroll: true })
    }
  }, [])

  // Tab stays inside the sheet: the page behind it is covered and must not take the cursor.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    function handleTab(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !panel) return
      // A sheet opened from this one sits later in the page and handles its own Tab.
      if (!isTopDialog(panel)) return
      const stops = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => element.tabIndex >= 0)
      const active = document.activeElement
      const isOutside = !panel.contains(active) || active === panel
      const isAtEnd = active === stops[event.shiftKey ? 0 : stops.length - 1]
      if (!isOutside && !isAtEnd) return
      event.preventDefault()
      // A hidden control refuses the cursor, so try them in order until one takes it.
      const candidates = event.shiftKey ? stops.reverse() : stops
      const hasLanded = candidates.some((element) => {
        element.focus()
        return document.activeElement === element
      })
      if (!hasLanded) panel.focus({ preventScroll: true })
    }
    document.addEventListener('keydown', handleTab)
    return () => document.removeEventListener('keydown', handleTab)
  }, [])

  const hasEscape = isDismissable || onEscape !== undefined
  useEffect(() => {
    if (!hasEscape) return
    function handleKeyDown(event: KeyboardEvent) {
      // A sheet opened from this one takes the key: one press closes one sheet.
      if (event.key !== 'Escape' || !isTopDialog(panelRef.current)) return
      event.stopPropagation()
      ;(onEscapeRef.current ?? onCloseRef.current)()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [hasEscape])

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 motion-safe:animate-[gs-fade-in_180ms_ease-out] lg:items-center lg:p-4"
      onClick={(event) => {
        if (isDismissable && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-label={title ?? ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={cn(
          'flex max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top)-0.5rem))] w-full max-w-md flex-col gap-3 overflow-y-auto overscroll-contain rounded-t-3xl border border-b-0 border-border bg-background px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl outline-none motion-safe:animate-[gs-sheet-in_260ms_cubic-bezier(0.2,0.9,0.3,1)] lg:rounded-3xl lg:border-b lg:pb-4',
          className,
        )}
      >
        <span aria-hidden="true" className="mx-auto mb-1 h-1.5 w-10 shrink-0 rounded-full bg-border lg:hidden" />
        {title && <h2 className="text-xl font-bold">{title}</h2>}
        {children}
      </div>
    </div>,
    document.body,
  )
}
