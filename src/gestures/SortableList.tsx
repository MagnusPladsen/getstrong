import { GripVertical } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

const SETTLE_MS = 200
const SETTLE_EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const LIFT_SCALE = 1.02
/** A thin accent ring plus a drop shadow: the ring keeps the lift visible on dark themes, where shadows barely show. */
const LIFT_SHADOW = '0 0 0 2px var(--primary), 0 16px 32px -8px rgb(0 0 0 / 0.5), 0 4px 10px -4px rgb(0 0 0 / 0.3)'
const LIFT_Z_INDEX = '20'
/** The strip at the top and bottom that scrolls the page while a drag hovers in it: this tall, or this share of the height. */
const EDGE_SCROLL_MIN_ZONE_PX = 88
const EDGE_SCROLL_ZONE_FRACTION = 0.18
const EDGE_SCROLL_MAX_PX_PER_FRAME = 16
/** How long a dropped item waits for the new order to arrive before it gives up and slides back. */
const REORDER_WAIT_MS = 1200

interface Slot {
  top: number
  height: number
}

interface Drag {
  pointerId: number
  key: string
  fromIndex: number
  toIndex: number
  startPointerY: number
  lastPointerY: number
  startScroll: number
  slots: Slot[]
  gap: number
  scroller: HTMLElement | null
  frame: number
}

interface Settling {
  key: string
  /** Where the dropped item sat before the drag, measured from the top of the scrolled content. */
  fromTop: number
  scroller: HTMLElement | null
  timeout: ReturnType<typeof setTimeout>
}

export interface SortableListProps<T> {
  items: T[]
  /** A stable id for the item. It must not change when the item moves, so never use the index. */
  getKey: (item: T) => string
  /** Accessible name of the item's drag handle, e.g. "Move Back Squat". */
  getLabel: (item: T) => string
  /** Called once per move with the old and new index. Reorder `items` in response. */
  onReorder: (fromIndex: number, toIndex: number) => void
  /** Draws one item. Place `handle` where the grip should sit. */
  renderItem: (item: T, handle: ReactNode, index: number) => ReactNode
  /** Text read out after a keyboard move. Defaults to "<label>, 2 / 5". */
  announceMove?: (item: T, position: number, total: number) => string
  /** Classes for the list, e.g. the gap between items. */
  className?: string
  /** Classes for each item's wrapper. Give it the item's rounding so the lift shadow follows the shape. */
  itemClassName?: string
  /** Classes for the grip button. */
  handleClassName?: string
  ariaLabel?: string
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** The nearest ancestor that scrolls, or null when the page itself does. */
function findScroller(element: HTMLElement | null): HTMLElement | null {
  let node = element?.parentElement ?? null
  while (node && node !== document.body && node !== document.documentElement) {
    const overflowY = getComputedStyle(node).overflowY
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node
    node = node.parentElement
  }
  return null
}

function scrollOffset(scroller: HTMLElement | null): number {
  return scroller ? scroller.scrollTop : window.scrollY
}

/** How far the element is shifted right now, part-way through a transition included. */
function currentShift(element: HTMLElement): number {
  const transform = getComputedStyle(element).transform
  if (!transform || transform === 'none' || typeof DOMMatrixReadOnly === 'undefined') return 0
  return new DOMMatrixReadOnly(transform).m42
}

/** How far to scroll this frame when the pointer sits near the top or bottom edge. Negative scrolls up. */
function edgeScrollStep(pointerY: number, scroller: HTMLElement | null): number {
  const bounds = scroller?.getBoundingClientRect()
  const top = bounds?.top ?? 0
  const bottom = bounds?.bottom ?? window.innerHeight
  const zone = Math.max(EDGE_SCROLL_MIN_ZONE_PX, (bottom - top) * EDGE_SCROLL_ZONE_FRACTION)
  const depthTop = top + zone - pointerY
  const depthBottom = pointerY - (bottom - zone)
  if (depthTop > 0) return -Math.ceil(Math.min(1, depthTop / zone) * EDGE_SCROLL_MAX_PX_PER_FRAME)
  if (depthBottom > 0) return Math.ceil(Math.min(1, depthBottom / zone) * EDGE_SCROLL_MAX_PX_PER_FRAME)
  return 0
}

const guardedHandles = new WeakSet<HTMLElement>()

/**
 * Keeps a touch on the grip to itself: no page scroll on browsers that ignore `touch-action`, and no
 * pull-to-close when the list sits inside a bottom sheet.
 */
function guardHandleTouches(handle: HTMLElement) {
  if (guardedHandles.has(handle)) return
  guardedHandles.add(handle)
  handle.addEventListener('touchstart', (event) => event.stopPropagation(), { passive: true })
  handle.addEventListener(
    'touchmove',
    (event) => {
      event.stopPropagation()
      if (event.cancelable) event.preventDefault()
    },
    { passive: false },
  )
}

/** Where the lifted item would land, given how far it has been dragged. */
function targetIndex(slots: Slot[], fromIndex: number, offset: number): number {
  const dragged = slots[fromIndex]
  const draggedTop = dragged.top + offset
  const draggedBottom = draggedTop + dragged.height
  let index = fromIndex
  slots.forEach((slot, at) => {
    const middle = slot.top + slot.height / 2
    if (at < fromIndex && draggedTop < middle) index -= 1
    if (at > fromIndex && draggedBottom > middle) index += 1
  })
  return index
}

/** How far the item at `at` steps aside while the lifted item hovers over `toIndex`. */
function shiftFor(at: number, fromIndex: number, toIndex: number, step: number): number {
  if (at > fromIndex && at <= toIndex) return -step
  if (at < fromIndex && at >= toIndex) return step
  return 0
}

/** The offset that puts the lifted item exactly into the slot at `toIndex`. */
function landingOffset(slots: Slot[], fromIndex: number, toIndex: number): number {
  if (toIndex === fromIndex) return 0
  const dragged = slots[fromIndex]
  const target = slots[toIndex]
  return toIndex < fromIndex ? target.top - dragged.top : target.top + target.height - dragged.height - dragged.top
}

/**
 * A list you reorder by dragging each item's grip, or with the arrow keys while the grip has focus.
 * The lifted item follows the finger, the others slide out of the way, and the page scrolls near its edges.
 * Only the grip blocks scrolling, so the rest of the item still scrolls and swipes as usual.
 */
export function SortableList<T>({
  items,
  getKey,
  getLabel,
  onReorder,
  renderItem,
  announceMove,
  className,
  itemClassName,
  handleClassName,
  ariaLabel,
}: SortableListProps<T>) {
  const itemElements = useRef(new Map<string, HTMLLIElement>())
  const handleElements = useRef(new Map<string, HTMLButtonElement>())
  const dragRef = useRef<Drag>(undefined)
  const settlingRef = useRef<Settling>(undefined)
  const refocusKeyRef = useRef<string>(undefined)
  const [announcement, setAnnouncement] = useState('')
  const keys = items.map(getKey)
  const order = keys.join('\n')
  const keysRef = useRef(keys)
  useEffect(() => {
    keysRef.current = keys
  })

  function elementsInOrder(): HTMLLIElement[] {
    return keysRef.current.flatMap((key) => itemElements.current.get(key) ?? [])
  }

  function place(element: HTMLElement, offset: number, isLifted: boolean, isAnimated: boolean) {
    const canAnimate = isAnimated && !prefersReducedMotion()
    const scale = isLifted && !prefersReducedMotion() ? ` scale(${LIFT_SCALE})` : ''
    element.style.transition = canAnimate ? `transform ${SETTLE_MS}ms ${SETTLE_EASING}, box-shadow ${SETTLE_MS}ms ease-out` : 'none'
    element.style.transform = offset === 0 && !isLifted ? '' : `translate3d(0, ${offset}px, 0)${scale}`
    element.style.boxShadow = isLifted ? LIFT_SHADOW : ''
    element.style.zIndex = isLifted ? LIFT_Z_INDEX : ''
    if (isLifted) element.dataset.dragging = 'true'
    else delete element.dataset.dragging
  }

  function clearStyles(isAnimated: boolean) {
    for (const element of itemElements.current.values()) {
      place(element, 0, false, isAnimated)
      if (!isAnimated) element.style.position = ''
    }
  }

  function dragOffset(drag: Drag): number {
    const raw = drag.lastPointerY - drag.startPointerY + scrollOffset(drag.scroller) - drag.startScroll
    const dragged = drag.slots[drag.fromIndex]
    const first = drag.slots[0]
    const last = drag.slots[drag.slots.length - 1]
    return Math.min(Math.max(raw, first.top - dragged.top), last.top + last.height - dragged.height - dragged.top)
  }

  function paintDrag(drag: Drag) {
    const offset = dragOffset(drag)
    const elements = elementsInOrder()
    const toIndex = targetIndex(drag.slots, drag.fromIndex, offset)
    const step = drag.slots[drag.fromIndex].height + drag.gap
    if (toIndex !== drag.toIndex) {
      drag.toIndex = toIndex
      elements.forEach((element, at) => {
        if (at !== drag.fromIndex) place(element, shiftFor(at, drag.fromIndex, toIndex, step), false, true)
      })
    }
    const dragged = elements[drag.fromIndex]
    if (dragged) place(dragged, offset, true, false)
  }

  function runEdgeScroll() {
    const drag = dragRef.current
    if (!drag) return
    const step = edgeScrollStep(drag.lastPointerY, drag.scroller)
    if (step !== 0) {
      if (drag.scroller) drag.scroller.scrollTop += step
      else window.scrollBy(0, step)
      paintDrag(drag)
    }
    drag.frame = requestAnimationFrame(runEdgeScroll)
  }

  function stopSettling() {
    if (!settlingRef.current) return
    clearTimeout(settlingRef.current.timeout)
    settlingRef.current = undefined
  }

  function endDrag(isCommitted: boolean) {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = undefined
    cancelAnimationFrame(drag.frame)
    const elements = elementsInOrder()
    const dragged = elements[drag.fromIndex]
    const toIndex = isCommitted ? drag.toIndex : drag.fromIndex
    if (toIndex === drag.fromIndex) {
      clearStyles(true)
      if (dragged) dragged.style.zIndex = LIFT_Z_INDEX
      setTimeout(() => !dragRef.current && !settlingRef.current && clearStyles(false), SETTLE_MS)
      return
    }
    const step = drag.slots[drag.fromIndex].height + drag.gap
    elements.forEach((element, at) => {
      if (at !== drag.fromIndex) place(element, shiftFor(at, drag.fromIndex, toIndex, step), false, true)
    })
    if (dragged) {
      place(dragged, landingOffset(drag.slots, drag.fromIndex, toIndex), false, true)
      dragged.style.zIndex = LIFT_Z_INDEX
    }
    settlingRef.current = {
      key: drag.key,
      fromTop: drag.slots[drag.fromIndex].top,
      scroller: drag.scroller,
      timeout: setTimeout(() => {
        settlingRef.current = undefined
        clearStyles(true)
      }, REORDER_WAIT_MS),
    }
    haptic('light')
    onReorder(drag.fromIndex, toIndex)
  }

  // The new order has arrived (or the list changed under a drag): hand the layout back to the browser.
  useLayoutEffect(() => {
    const settling = settlingRef.current
    const settled = settling && itemElements.current.get(settling.key)
    const shownTop = settling && settled ? settling.fromTop + currentShift(settled) : undefined
    if (dragRef.current) {
      cancelAnimationFrame(dragRef.current.frame)
      dragRef.current = undefined
    }
    stopSettling()
    clearStyles(false)
    if (settling && settled && shownTop !== undefined) {
      const leftover = shownTop - (settled.getBoundingClientRect().top + scrollOffset(settling.scroller))
      if (Math.abs(leftover) >= 1 && !prefersReducedMotion()) {
        settled.style.position = 'relative'
        settled.style.zIndex = LIFT_Z_INDEX
        settled.style.transform = `translate3d(0, ${leftover}px, 0)`
        void settled.offsetHeight
        settled.style.transition = `transform ${SETTLE_MS}ms ${SETTLE_EASING}`
        settled.style.transform = ''
        setTimeout(() => !dragRef.current && !settlingRef.current && clearStyles(false), SETTLE_MS)
      }
    }
    const refocusKey = refocusKeyRef.current
    refocusKeyRef.current = undefined
    if (refocusKey) handleElements.current.get(refocusKey)?.focus({ preventScroll: true })
  }, [order])

  useEffect(
    () => () => {
      if (dragRef.current) cancelAnimationFrame(dragRef.current.frame)
      if (settlingRef.current) clearTimeout(settlingRef.current.timeout)
    },
    [],
  )

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, key: string, index: number) {
    // Keeps a swipeable row around the item from reading this drag as a swipe.
    event.stopPropagation()
    if (dragRef.current || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    stopSettling()
    clearStyles(false)
    const elements = elementsInOrder()
    const dragged = elements[index]
    if (!dragged || elements.length !== keysRef.current.length) return
    const scroller = findScroller(dragged)
    const scroll = scrollOffset(scroller)
    const slots = elements.map((element) => {
      const bounds = element.getBoundingClientRect()
      return { top: bounds.top + scroll, height: bounds.height }
    })
    const gap = slots.length > 1 ? Math.max(0, slots[1].top - slots[0].top - slots[0].height) : 0
    event.currentTarget.setPointerCapture?.(event.pointerId)
    for (const element of elements) element.style.position = 'relative'
    const drag: Drag = {
      pointerId: event.pointerId,
      key,
      fromIndex: index,
      toIndex: index,
      startPointerY: event.clientY,
      lastPointerY: event.clientY,
      startScroll: scroll,
      slots,
      gap,
      scroller,
      frame: 0,
    }
    dragRef.current = drag
    place(dragged, 0, true, true)
    drag.frame = requestAnimationFrame(runEdgeScroll)
    haptic('light')
  }

  function handlePointerMove(event: PointerEvent) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.lastPointerY = event.clientY
    paintDrag(drag)
  }

  function handlePointerEnd(event: PointerEvent, isCommitted: boolean) {
    if (dragRef.current?.pointerId === event.pointerId) endDrag(isCommitted)
  }

  function handleKeyDown(event: KeyboardEvent, item: T, key: string, index: number) {
    if (event.key === 'Escape' && dragRef.current) return endDrag(false)
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    if (step === 0) return
    event.preventDefault()
    const toIndex = index + step
    if (toIndex < 0 || toIndex >= items.length || dragRef.current) return
    refocusKeyRef.current = key
    setAnnouncement(announceMove?.(item, toIndex + 1, items.length) ?? `${getLabel(item)}, ${toIndex + 1} / ${items.length}`)
    onReorder(index, toIndex)
  }

  function renderHandle(item: T, key: string, index: number): ReactNode {
    return (
      <button
        ref={(element) => {
          if (element) {
            handleElements.current.set(key, element)
            guardHandleTouches(element)
          } else handleElements.current.delete(key)
        }}
        type="button"
        aria-label={getLabel(item)}
        aria-keyshortcuts="ArrowUp ArrowDown"
        onPointerDown={(event) => handlePointerDown(event, key, index)}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => handlePointerEnd(event, true)}
        onPointerCancel={(event) => handlePointerEnd(event, false)}
        onLostPointerCapture={(event) => handlePointerEnd(event, false)}
        onKeyDown={(event) => handleKeyDown(event, item, key, index)}
        onContextMenu={(event) => event.preventDefault()}
        className={cn(
          'flex size-11 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-full text-muted-foreground [-webkit-touch-callout:none] active:cursor-grabbing active:bg-secondary active:text-foreground focus-visible:outline-2 focus-visible:outline-primary',
          handleClassName,
        )}
      >
        <GripVertical aria-hidden="true" className="size-5" />
      </button>
    )
  }

  return (
    <>
      <ul aria-label={ariaLabel} className={cn('flex flex-col', className)}>
        {items.map((item, index) => {
          const key = keys[index]
          return (
            <li
              key={key}
              ref={(element) => {
                if (element) itemElements.current.set(key, element)
                else itemElements.current.delete(key)
              }}
              className={itemClassName}
            >
              {renderItem(item, renderHandle(item, key, index), index)}
            </li>
          )
        })}
      </ul>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  )
}
