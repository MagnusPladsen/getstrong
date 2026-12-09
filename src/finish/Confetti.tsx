import type { CSSProperties } from 'react'
import { TIER_INFO, TIERS } from '@/xp/achievements'

const PIECE_COUNT = 36
const COLORS = TIERS.map((tier) => TIER_INFO[tier].fill)

/** Deterministic pseudo-random spread so the burst looks the same on every render. */
function spread(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

const PIECES = Array.from({ length: PIECE_COUNT }, (_, index) => ({
  id: index,
  style: {
    left: `${spread(index, 1) * 100}%`,
    background: COLORS[index % COLORS.length],
    animationDelay: `${spread(index, 2) * 600}ms`,
    animationDuration: `${1800 + spread(index, 3) * 1400}ms`,
    '--gs-drift': `${(spread(index, 4) - 0.5) * 120}px`,
    width: `${6 + spread(index, 5) * 6}px`,
    height: `${10 + spread(index, 6) * 8}px`,
  } as CSSProperties,
}))

/** A one-off confetti burst; hidden for reduced motion. */
export function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
      {PIECES.map((piece) => (
        <span key={piece.id} className="absolute -top-4 rounded-[2px] opacity-0 animate-[gs-confetti_2s_ease-in_both]" style={piece.style} />
      ))}
    </div>
  )
}
