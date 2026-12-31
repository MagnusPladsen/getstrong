import { useEffect, useLayoutEffect, useRef } from 'react'
import { NavigationType, useLocation, useNavigationType, type Location } from 'react-router'

/** Scroll offset per history entry, so Back returns to where you were. Kept in memory for this app launch. */
const savedOffsets = new Map<string, number>()

/** Frames to keep trying a restore while the page's own data is still loading and the document is too short. */
const MAX_RESTORE_FRAMES = 90
const USER_SCROLL_EVENTS = ['touchstart', 'wheel', 'keydown', 'mousedown'] as const

export type ScrollMove = 'restore' | 'top' | 'smooth-top' | 'keep'

type PageAddress = Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>

/**
 * What the window should do when the route changes: Back and Forward restore the old offset,
 * a new page starts at the top, a tap on a link to the page you are already on (the active tab) glides to the top,
 * and a change of only the query string, hash or history state (an in-page tab) stays put.
 */
export function scrollMoveFor(previous: PageAddress, next: PageAddress, navigationType: NavigationType): ScrollMove {
  if (navigationType === NavigationType.Pop) return 'restore'
  if (previous.pathname !== next.pathname) return 'top'
  // A link to the current address arrives as a REPLACE with no state; code that only swaps the state must not move the page.
  const isSameAddress = previous.search === next.search && previous.hash === next.hash
  return isSameAddress && next.state == null ? 'smooth-top' : 'keep'
}

function maxScrollTop(): number {
  return document.documentElement.scrollHeight - window.innerHeight
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Scrolls to `offset` once the page is tall enough to reach it. A page that is still loading its data is too short at first,
 * so this waits a few frames instead of landing somewhere in between. Returns a cancel function.
 */
function restoreOffset(offset: number): () => void {
  let frameId = 0
  let framesLeft = MAX_RESTORE_FRAMES
  const stop = () => {
    cancelAnimationFrame(frameId)
    for (const eventName of USER_SCROLL_EVENTS) window.removeEventListener(eventName, stop)
  }
  const attempt = () => {
    framesLeft -= 1
    const isReachable = maxScrollTop() >= offset
    if (!isReachable && framesLeft > 0) {
      frameId = requestAnimationFrame(attempt)
      return
    }
    window.scrollTo(0, offset)
    stop()
  }
  for (const eventName of USER_SCROLL_EVENTS) window.addEventListener(eventName, stop, { passive: true })
  attempt()
  return stop
}

/**
 * Window scroll that behaves like an app: new pages open at the top, Back returns to your place. Mount once, inside the router.
 * While `isOverlayOpen` (the phone's workout drawer covers the page) the page under it keeps its place: opening and
 * closing the overlay is not a page change.
 */
export function useScrollRestoration(isOverlayOpen = false): void {
  const location = useLocation()
  const navigationType = useNavigationType()
  const previous = useRef(location)
  const shownKey = useRef(location.key)

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    const saveOffset = () => savedOffsets.set(shownKey.current, window.scrollY)
    window.addEventListener('scroll', saveOffset, { passive: true })
    return () => window.removeEventListener('scroll', saveOffset)
  }, [])

  useLayoutEffect(() => {
    if (isOverlayOpen) return
    const from = previous.current
    // Back from the overlay to the page that was under it: nothing moved.
    if (from === location || from.key === location.key) return
    previous.current = location
    shownKey.current = location.key
    const move = scrollMoveFor(from, location, navigationType)
    if (move === 'keep') return
    if (move === 'restore') return restoreOffset(savedOffsets.get(location.key) ?? 0)
    savedOffsets.set(location.key, 0)
    if (move === 'smooth-top' && !prefersReducedMotion()) window.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [location, navigationType, isOverlayOpen])
}

/** Test helper: forget every saved offset. */
export function resetScrollRestorationForTests(): void {
  savedOffsets.clear()
}
