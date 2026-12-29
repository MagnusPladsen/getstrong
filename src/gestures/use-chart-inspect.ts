import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { haptic } from '@/lib/haptics'

const TAP_SLOP_PX = 8

interface ChartInspect {
  /** The point being read, or undefined when none is picked. */
  activeIndex: number | undefined
  /** Spread on the chart's `<svg>`. */
  chartProps: {
    ref: RefObject<SVGSVGElement>
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => void
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => void
    onPointerUp: (event: PointerEvent<SVGSVGElement>) => void
    onPointerLeave: (event: PointerEvent<SVGSVGElement>) => void
    style: CSSProperties
    'data-no-swipe'?: string
  }
}

function nearestIndex(positions: number[], ratio: number): number {
  let best = 0
  positions.forEach((position, index) => {
    if (Math.abs(position - ratio) < Math.abs(positions[best] - ratio)) best = index
  })
  return best
}

/**
 * Lets a chart be read with a finger: tap it to pick the nearest point, then drag sideways to move
 * along the points. Tap the same point again, or anywhere outside the chart, to let go. With a mouse
 * the point under the pointer is picked while hovering.
 *
 * `positions` holds where each point sits across the chart's width, from 0 (left edge) to 1 (right edge).
 */
export function useChartInspect(positions: number[]): ChartInspect {
  const [picked, setPicked] = useState<number>()
  const chartRef = useRef<SVGSVGElement>(null)
  const pressStart = useRef<{ x: number; y: number }>(undefined)
  const activeIndex = picked !== undefined && picked < positions.length ? picked : undefined
  const isActive = activeIndex !== undefined

  useEffect(() => {
    if (!isActive) return
    function handlePressOutside(event: globalThis.PointerEvent) {
      if (event.target instanceof Node && chartRef.current?.contains(event.target)) return
      setPicked(undefined)
    }
    document.addEventListener('pointerdown', handlePressOutside)
    return () => document.removeEventListener('pointerdown', handlePressOutside)
  }, [isActive])

  function indexAt(event: PointerEvent<SVGSVGElement>): number {
    const bounds = event.currentTarget.getBoundingClientRect()
    const ratio = bounds.width > 0 ? (event.clientX - bounds.left) / bounds.width : 0
    return nearestIndex(positions, ratio)
  }

  function pick(index: number) {
    if (index !== activeIndex) haptic('light')
    setPicked(index)
  }

  return {
    activeIndex,
    chartProps: {
      ref: chartRef,
      onPointerDown: (event) => {
        pressStart.current = { x: event.clientX, y: event.clientY }
      },
      onPointerMove: (event) => {
        if (positions.length === 0) return
        if (event.pointerType === 'mouse') setPicked(indexAt(event))
        else if (isActive) pick(indexAt(event))
      },
      onPointerUp: (event) => {
        const start = pressStart.current
        pressStart.current = undefined
        if (!start || event.pointerType === 'mouse' || positions.length === 0) return
        const hasMoved = Math.abs(event.clientX - start.x) > TAP_SLOP_PX || Math.abs(event.clientY - start.y) > TAP_SLOP_PX
        if (hasMoved) return
        const index = indexAt(event)
        if (index === activeIndex) setPicked(undefined)
        else pick(index)
      },
      onPointerLeave: (event) => {
        if (event.pointerType === 'mouse') setPicked(undefined)
      },
      style: { touchAction: 'pan-y' },
      'data-no-swipe': isActive ? '' : undefined,
    },
  }
}
