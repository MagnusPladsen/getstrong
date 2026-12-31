import { useEffect, useRef } from 'react'
import { NavigationType, useLocation, useNavigationType } from 'react-router'
import { useWorkoutPresentation } from './drawer/presentation'

/** The row `SetRow` marks as the set to do next. */
const NEXT_SET_SELECTOR = '[data-next-set]'
const FIRST_PAGE_KEY = 'default'

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Keeps the next set in view. Opening a workout that is under way jumps straight to it, so a long
 * workout does not start at the top again. Ticking a set glides the page up when the next row would
 * sit under the rest banner or below the screen; a row that is already in view does not move.
 */
export function useNextSetScroll(nextSetId: string | undefined, doneCount: number): void {
  const location = useLocation()
  const navigationType = useNavigationType()
  const previousDoneCount = useRef<number>(undefined)
  // Going back to this page restores the old scroll position instead. The phone's drawer scrolls by itself and
  // stays mounted, so nothing restores it: there the first look always goes to the next set.
  const isInDrawer = useWorkoutPresentation() === 'drawer'
  const isReturning = !isInDrawer && navigationType === NavigationType.Pop && location.key !== FIRST_PAGE_KEY

  useEffect(() => {
    const previous = previousDoneCount.current
    previousDoneCount.current = doneCount
    const row = document.querySelector<HTMLElement>(NEXT_SET_SELECTOR)
    if (!row || typeof row.scrollIntoView !== 'function') return
    if (previous === undefined) {
      if (doneCount > 0 && !isReturning) row.scrollIntoView({ block: 'center' })
      return
    }
    if (doneCount > previous) row.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [nextSetId, doneCount, isReturning])
}
