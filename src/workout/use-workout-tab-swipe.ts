import { useLayoutEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSwipePaging, type PageDirection } from '@/gestures/use-swipe-paging'
import { useWorkoutStatus } from '@/session/use-workout-status'

/** The three views of the Workout tab, in the order of their switch. */
export const WORKOUT_TAB_PATHS = ['/workout', '/templates', '/history']

interface TabSwipeState {
  workoutTabSlide?: PageDirection
}

/**
 * Swipe sideways to move between Start, Templates and History. Returns the ref for the part of the page
 * under the switch. Rows that swipe left themselves keep that gesture: see `keepLeftSwipes`.
 */
export function useWorkoutTabSwipe(): (element: HTMLDivElement | null) => void {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const isRunning = !!useWorkoutStatus()
  const index = WORKOUT_TAB_PATHS.indexOf(pathname)
  const cameFrom = (state as TabSwipeState | null)?.workoutTabSlide

  function go(direction: PageDirection) {
    const target = WORKOUT_TAB_PATHS[index + (direction === 'next' ? 1 : -1)]
    if (target) void navigate(target, { replace: true, state: { workoutTabSlide: direction } satisfies TabSwipeState })
  }

  const paging = useSwipePaging({
    onPrevious: () => go('previous'),
    onNext: () => go('next'),
    // While a workout runs the first view is the workout itself, full screen: too big a jump for a stray swipe.
    canGoPrevious: index > 1 || (index === 1 && !isRunning),
    canGoNext: index >= 0 && index < WORKOUT_TAB_PATHS.length - 1,
  })
  const { slideIn } = paging

  useLayoutEffect(() => {
    if (cameFrom) slideIn(cameFrom)
  }, [cameFrom, slideIn])

  return paging.ref
}

const startXByElement = new WeakMap<HTMLElement, number>()

function rememberStart(event: TouchEvent) {
  const touch = event.touches[0]
  if (touch && event.currentTarget instanceof HTMLElement) startXByElement.set(event.currentTarget, touch.clientX)
}

function stopLeftwardMove(event: TouchEvent) {
  const touch = event.touches[0]
  const startX = event.currentTarget instanceof HTMLElement ? startXByElement.get(event.currentTarget) : undefined
  if (touch && startX !== undefined && touch.clientX < startX) event.stopPropagation()
}

/**
 * Ref for a list whose rows swipe left to delete or archive. A drag to the left stays with the row,
 * so it never also turns the page; a drag to the right still goes back one view.
 */
export function keepLeftSwipes(element: HTMLElement | null): void {
  // Adding the same listeners again is a no-op, so React may call this ref as often as it likes.
  element?.addEventListener('touchstart', rememberStart, { passive: true })
  element?.addEventListener('touchmove', stopLeftwardMove, { passive: true })
}
