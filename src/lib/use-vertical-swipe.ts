import { useRef, type TouchEvent } from 'react'

const MIN_SWIPE_PX = 40

/** Touch handlers that call onSwipe after a mostly vertical swipe in the given direction. */
export function useVerticalSwipe(direction: 'up' | 'down', onSwipe: () => void) {
  const startRef = useRef<{ x: number; y: number }>(undefined)
  return {
    onTouchStart(event: TouchEvent) {
      const touch = event.touches[0]
      startRef.current = touch && { x: touch.clientX, y: touch.clientY }
    },
    onTouchEnd(event: TouchEvent) {
      const start = startRef.current
      const touch = event.changedTouches[0]
      startRef.current = undefined
      if (!start || !touch) return
      const deltaY = (touch.clientY - start.y) * (direction === 'down' ? 1 : -1)
      if (deltaY >= MIN_SWIPE_PX && deltaY > Math.abs(touch.clientX - start.x)) onSwipe()
    },
  }
}
