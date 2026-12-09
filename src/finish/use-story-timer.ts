import { useEffect, useState } from 'react'

export const SLIDE_MS = 6000
const TICK_MS = 100

interface StoryTimer {
  index: number
  /** Progress through the current slide, 0 to 1. */
  progress: number
  goTo: (index: number) => void
}

/** Moves through `count` slides on a timer; calls `onEnd` after the last one. Pauses while `isPaused`. */
export function useStoryTimer(count: number, startIndex: number, isPaused: boolean, onEnd: () => void): StoryTimer {
  const [position, setPosition] = useState({ index: startIndex, elapsedMs: 0 })

  useEffect(() => {
    if (isPaused) return
    const timer = window.setInterval(() => {
      setPosition((current) => {
        const elapsedMs = current.elapsedMs + TICK_MS
        if (elapsedMs < SLIDE_MS) return { ...current, elapsedMs }
        return { index: current.index + 1, elapsedMs: 0 }
      })
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [isPaused])

  useEffect(() => {
    if (position.index >= count) onEnd()
  }, [position.index, count, onEnd])

  return {
    index: Math.min(position.index, count - 1),
    progress: position.elapsedMs / SLIDE_MS,
    goTo: (index) => setPosition({ index: Math.max(0, index), elapsedMs: 0 }),
  }
}
