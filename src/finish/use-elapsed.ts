import { useEffect, useState } from 'react'

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** Milliseconds since the animation started, capped at `durationMs`; restarts when `runKey` changes. Jumps to the end for reduced motion. */
export function useElapsed(durationMs: number, runKey: number): number {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) {
      const frame = requestAnimationFrame(() => setElapsed(durationMs))
      return () => cancelAnimationFrame(frame)
    }
    let frame = 0
    const start = performance.now()
    function tick(now: number) {
      const next = Math.min(durationMs, now - start)
      setElapsed(next)
      if (next < durationMs) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [durationMs, runKey])

  return elapsed
}
