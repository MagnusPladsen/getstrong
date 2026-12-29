import { useCallback, useEffect, useRef } from 'react'
import { haptic } from '@/lib/haptics'

const DIRECTION_LOCK_PX = 10
const COMMIT_PX = 64
const COMMIT_FRACTION = 0.2
const FLICK_PX_PER_MS = 0.45
const FLICK_MIN_PX = 28
const BLOCKED_RESISTANCE = 0.18
const FADE_DISTANCE_FRACTION = 0.9
const EXIT_MS = 120
const ENTER_MS = 220
const ENTER_OFFSET_PX = 36
/** Leave the screen edges to the phone's own back and forward swipe. */
const SCREEN_EDGE_PX = 20
const FALLBACK_WIDTH_PX = 320
const EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

export type PageDirection = 'previous' | 'next'

interface SwipePagingOptions {
  /** Runs after a swipe to the right (the finger drags the earlier page in from the left). */
  onPrevious: () => void
  /** Runs after a swipe to the left. */
  onNext: () => void
  canGoPrevious?: boolean
  canGoNext?: boolean
  isDisabled?: boolean
}

interface SwipePaging<T extends HTMLElement> {
  /** Put this on the element whose content changes with the page. It may mount later than the hook. */
  ref: (element: T | null) => void
  /** Slides the new content in from the side it came from. Call it right after a button changed the page. */
  slideIn: (direction: PageDirection) => void
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** True when the touch began somewhere that already uses sideways movement: a text field, a slider, a row of chips that scrolls or an area marked `data-no-swipe`. */
function startsInSidewaysControl(target: EventTarget | null, container: HTMLElement): boolean {
  let node = target instanceof Element ? target : null
  while (node && node !== container) {
    if (node.hasAttribute('data-no-swipe')) return true
    if (node instanceof HTMLElement && (TYPING_TAGS.has(node.tagName) || node.isContentEditable || scrollsSideways(node))) return true
    node = node.parentElement
  }
  return false
}

function scrollsSideways(element: HTMLElement): boolean {
  if (element.scrollWidth <= element.clientWidth) return false
  const overflowX = getComputedStyle(element).overflowX
  return overflowX === 'auto' || overflowX === 'scroll'
}

function isAtScreenEdge(clientX: number): boolean {
  return clientX < SCREEN_EDGE_PX || clientX > window.innerWidth - SCREEN_EDGE_PX
}

function clearStyles(element: HTMLElement) {
  element.style.transition = ''
  element.style.transform = ''
  element.style.opacity = ''
}

function playSlideIn(element: HTMLElement, direction: PageDirection) {
  if (prefersReducedMotion()) return clearStyles(element)
  const from = direction === 'next' ? ENTER_OFFSET_PX : -ENTER_OFFSET_PX
  element.style.transition = 'none'
  element.style.transform = `translate3d(${from}px, 0, 0)`
  element.style.opacity = '0'
  void element.offsetWidth
  element.style.transition = `transform ${ENTER_MS}ms ${EASING}, opacity ${ENTER_MS}ms ease-out`
  element.style.transform = ''
  element.style.opacity = ''
}

/** Wires the swipe to one element and returns the function that unwires it. */
function attachSwipePaging(element: HTMLElement, getOptions: () => SwipePagingOptions): () => void {
  let start: { x: number; y: number; time: number } | undefined
  let isSwiping = false
  let offset = 0
  let exitTimer: number | undefined
  element.style.touchAction = 'pan-y'

  function canGo(direction: PageDirection): boolean {
    const current = getOptions()
    return direction === 'next' ? current.canGoNext !== false : current.canGoPrevious !== false
  }

  function paint(nextOffset: number, transitionMs = 0) {
    const width = element.offsetWidth || FALLBACK_WIDTH_PX
    offset = nextOffset
    element.style.transition = transitionMs > 0 ? `transform ${transitionMs}ms ${EASING}, opacity ${transitionMs}ms ease-out` : 'none'
    element.style.transform = nextOffset === 0 ? '' : `translate3d(${nextOffset}px, 0, 0)`
    element.style.opacity = nextOffset === 0 ? '' : String(Math.max(0, 1 - Math.abs(nextOffset) / (width * FADE_DISTANCE_FRACTION)))
  }

  function handleTouchStart(event: TouchEvent) {
    const touch = event.touches[0]
    start = undefined
    isSwiping = false
    if (!touch || event.touches.length > 1 || getOptions().isDisabled) return
    if (isAtScreenEdge(touch.clientX) || startsInSidewaysControl(event.target, element)) return
    start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp }
  }

  function handleTouchMove(event: TouchEvent) {
    const touch = event.touches[0]
    if (!start || !touch) return
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (!isSwiping) {
      if (Math.abs(deltaX) < DIRECTION_LOCK_PX && Math.abs(deltaY) < DIRECTION_LOCK_PX) return
      if (Math.abs(deltaX) <= Math.abs(deltaY)) {
        start = undefined
        return
      }
      isSwiping = true
      window.clearTimeout(exitTimer)
    }
    if (event.cancelable) event.preventDefault()
    const direction: PageDirection = deltaX < 0 ? 'next' : 'previous'
    paint(canGo(direction) ? deltaX : deltaX * BLOCKED_RESISTANCE)
  }

  function handleTouchEnd(event: TouchEvent) {
    if (!start || !isSwiping) {
      start = undefined
      return
    }
    const width = element.offsetWidth || FALLBACK_WIDTH_PX
    const direction: PageDirection = offset < 0 ? 'next' : 'previous'
    const distance = Math.abs(offset)
    const velocity = distance / Math.max(1, event.timeStamp - start.time)
    const isCommitted = canGo(direction) && (distance >= Math.min(COMMIT_PX, width * COMMIT_FRACTION) || (velocity >= FLICK_PX_PER_MS && distance >= FLICK_MIN_PX))
    start = undefined
    isSwiping = false
    if (!isCommitted || event.type === 'touchcancel') return paint(0, ENTER_MS)
    haptic('light')
    const turnPage = () => {
      const current = getOptions()
      if (direction === 'next') current.onNext()
      else current.onPrevious()
      if (element.isConnected) playSlideIn(element, direction)
    }
    if (prefersReducedMotion()) return turnPage()
    paint(direction === 'next' ? -width / 2 : width / 2, EXIT_MS)
    element.style.opacity = '0'
    exitTimer = window.setTimeout(turnPage, EXIT_MS)
  }

  element.addEventListener('touchstart', handleTouchStart, { passive: true })
  element.addEventListener('touchmove', handleTouchMove, { passive: false })
  element.addEventListener('touchend', handleTouchEnd)
  element.addEventListener('touchcancel', handleTouchEnd)
  return () => {
    window.clearTimeout(exitTimer)
    element.removeEventListener('touchstart', handleTouchStart)
    element.removeEventListener('touchmove', handleTouchMove)
    element.removeEventListener('touchend', handleTouchEnd)
    element.removeEventListener('touchcancel', handleTouchEnd)
    element.style.touchAction = ''
    clearStyles(element)
  }
}

/**
 * Swipe sideways to page through weeks, months or tabs. The content follows the finger, and past the
 * tipping point (or on a quick flick) the next page slides in. Up and down still scroll the page.
 * Keep the arrow buttons as well, for people who don't swipe.
 */
export function useSwipePaging<T extends HTMLElement = HTMLDivElement>(options: SwipePagingOptions): SwipePaging<T> {
  const elementRef = useRef<T | null>(null)
  const detachRef = useRef<(() => void) | undefined>(undefined)
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  const ref = useCallback((element: T | null) => {
    detachRef.current?.()
    detachRef.current = element ? attachSwipePaging(element, () => optionsRef.current) : undefined
    elementRef.current = element
  }, [])

  const slideIn = useCallback((direction: PageDirection) => {
    if (elementRef.current) playSlideIn(elementRef.current, direction)
  }, [])

  return { ref, slideIn }
}
