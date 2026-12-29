import { useCallback, useEffect, useRef, type MouseEvent } from 'react'

const HOLD_DELAY_MS = 400
const REPEAT_EVERY_MS = 90

interface HoldRepeatHandlers {
  onPointerDown: () => void
  onPointerUp: () => void
  onPointerLeave: () => void
  onPointerCancel: () => void
  onClick: () => void
  onContextMenu: (event: MouseEvent) => void
}

/**
 * For + and − buttons: a tap steps once, and holding the button keeps stepping until it is let go.
 * Spread the returned handlers on the button in place of its own `onClick`.
 */
export function useHoldRepeat(onStep: () => void): HoldRepeatHandlers {
  const onStepRef = useRef(onStep)
  const delayTimer = useRef<number | undefined>(undefined)
  const repeatTimer = useRef<number | undefined>(undefined)
  const didRepeat = useRef(false)
  useEffect(() => {
    onStepRef.current = onStep
  })

  const stop = useCallback(() => {
    window.clearTimeout(delayTimer.current)
    window.clearInterval(repeatTimer.current)
  }, [])

  useEffect(() => stop, [stop])

  const start = useCallback(() => {
    stop()
    didRepeat.current = false
    delayTimer.current = window.setTimeout(() => {
      didRepeat.current = true
      onStepRef.current()
      repeatTimer.current = window.setInterval(() => onStepRef.current(), REPEAT_EVERY_MS)
    }, HOLD_DELAY_MS)
  }, [stop])

  const handleClick = useCallback(() => {
    stop()
    // The click that ends a hold has already stepped many times, so it does not count again.
    if (didRepeat.current) didRepeat.current = false
    else onStepRef.current()
  }, [stop])

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick: handleClick,
    onContextMenu: (event) => event.preventDefault(),
  }
}
