/** Who gets a touch on the workout drawer: the drawer (it moves) or the content under the finger (it scrolls, swipes, types). */

/** Where a touch began. `none` never moves the drawer. */
export type DragZone = 'header' | 'bar' | 'content' | 'none'

/** A pull down on the workout itself only counts when it begins this close to the top of the sheet. */
export const CONTENT_PULL_ZONE_PX = 260
/** Movement under this is still a tap. */
const DRAG_START_PX = 6
/** A pull on the content must be this many times more vertical than sideways, so a set row can still be swiped left. */
const CONTENT_VERTICAL_RATIO = 1.5
/** A swipe without finger-following (reduced motion) acts once it has gone this far. */
export const SWIPE_PX = 40

/** Marks the part of the open drawer that always drags it: the grab handle and the toolbar. */
export const DRAG_ZONE_ATTRIBUTE = 'data-drawer-drag-zone'
/** Marks the minimised bar. */
export const BAR_ATTRIBUTE = 'data-drawer-bar'

const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"]'

function isOwnedByContent(target: Element, scroller: HTMLElement): boolean {
  if (target.closest(EDITABLE_SELECTOR)) return true
  let node: Element | null = target
  while (node && node !== scroller) {
    if (node instanceof HTMLElement) {
      // A list inside the page that is scrolled away from its top, or a drag handle, keeps its own gesture.
      if (node.scrollHeight > node.clientHeight && node.scrollTop > 0) return true
      if (getComputedStyle(node).touchAction === 'none') return true
    }
    node = node.parentElement
  }
  return false
}

interface ZoneInput {
  target: EventTarget | null
  /** The finger's distance from the top edge of the sheet. */
  offsetFromSheetTop: number
  scroller: HTMLElement | null
  isOpen: boolean
}

/** Decides at touch start what a drag from here may do. */
export function zoneForTouch({ target, offsetFromSheetTop, scroller, isOpen }: ZoneInput): DragZone {
  if (!(target instanceof Element)) return 'none'
  if (!isOpen) return target.closest(`[${BAR_ATTRIBUTE}]`) ? 'bar' : 'none'
  if (target.closest(`[${DRAG_ZONE_ATTRIBUTE}]`)) return 'header'
  if (!scroller || !scroller.contains(target)) return 'none'
  if (scroller.scrollTop > 0 || offsetFromSheetTop > CONTENT_PULL_ZONE_PX) return 'none'
  return isOwnedByContent(target, scroller) ? 'none' : 'content'
}

export type ClaimDecision = 'wait' | 'claim' | 'release'

/**
 * Called on each move until the drag is claimed or given away. `deltaX`/`deltaY` are from the touch start
 * (down is positive). The header and the bar take any vertical drag; the content only a clear pull down.
 */
export function decideClaim(zone: DragZone, deltaX: number, deltaY: number): ClaimDecision {
  if (zone === 'none') return 'release'
  const absX = Math.abs(deltaX)
  const absY = Math.abs(deltaY)
  if (absX < DRAG_START_PX && absY < DRAG_START_PX) return 'wait'
  if (zone === 'content') return deltaY > 0 && absY > absX * CONTENT_VERTICAL_RATIO ? 'claim' : 'release'
  return absY >= absX ? 'claim' : 'release'
}

/** For a swipe that does not follow the finger: which way it asks the drawer to go, if it went far enough. */
export function swipeDirection(deltaX: number, deltaY: number): 'up' | 'down' | undefined {
  if (Math.abs(deltaY) < SWIPE_PX || Math.abs(deltaY) <= Math.abs(deltaX)) return undefined
  return deltaY > 0 ? 'down' : 'up'
}
