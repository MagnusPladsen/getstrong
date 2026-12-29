import { fireEvent } from '@testing-library/react'

interface Point {
  x: number
  y: number
}

/** Drags one finger from `from` to `to` over `element` with touch events, the way the swipe hooks listen. */
export function touchDrag(element: Element, from: Point, to: Point): void {
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  fireEvent.touchStart(element, { touches: [{ clientX: from.x, clientY: from.y }] })
  fireEvent.touchMove(element, { touches: [{ clientX: middle.x, clientY: middle.y }] })
  fireEvent.touchMove(element, { touches: [{ clientX: to.x, clientY: to.y }] })
  fireEvent.touchEnd(element, { touches: [] })
}

/** Swipes a `SwipeToDelete` row to the left with pointer events, far enough to delete when `distancePx` is large. */
export function swipeRowLeft(element: Element, distancePx: number): void {
  const pointer = { pointerId: 1, pointerType: 'touch', isPrimary: true }
  fireEvent.pointerDown(element, { ...pointer, clientX: 300, clientY: 20 })
  fireEvent.pointerMove(element, { ...pointer, clientX: 300 - distancePx / 2, clientY: 21 })
  fireEvent.pointerMove(element, { ...pointer, clientX: 300 - distancePx, clientY: 22 })
  fireEvent.pointerUp(element, { ...pointer, clientX: 300 - distancePx, clientY: 22 })
}
