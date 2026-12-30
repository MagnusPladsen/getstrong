import { useId } from 'react'
import type { BodySide, BodySvgProps } from './BodyFigure'
import {
  BODY_BACK,
  BODY_BACK_OUTLINE,
  BODY_BACK_VIEWBOX,
  BODY_FRONT,
  BODY_FRONT_OUTLINE,
  BODY_FRONT_VIEWBOX,
} from './body-paths'
import { DIAGRAM_COLORS } from './muscles'

/**
 * The anatomy drawing itself. Its path data is large (about 60 kB), so this file is loaded on demand:
 * use `BodySvg` from `BodyFigure.tsx`, which keeps the drawing's place until this has arrived.
 */
const SIDES = {
  front: { parts: BODY_FRONT, outline: BODY_FRONT_OUTLINE, viewBox: BODY_FRONT_VIEWBOX },
  back: { parts: BODY_BACK, outline: BODY_BACK_OUTLINE, viewBox: BODY_BACK_VIEWBOX },
}
const BACK_SLUGS = new Set(BODY_BACK.map((part) => part.slug))
const FRONT_SLUGS = new Set(BODY_FRONT.map((part) => part.slug))

/** The side that shows more of the coloured muscles; the front on a tie. */
function sideWithMost(slugs: Iterable<string>): BodySide {
  const all = [...slugs]
  const backCount = all.filter((slug) => BACK_SLUGS.has(slug)).length
  const frontCount = all.filter((slug) => FRONT_SLUGS.has(slug)).length
  return backCount > frontCount ? 'back' : 'front'
}

/** Stripe spacing and width of a hatched muscle, in drawing units (the body is 650 units wide). */
const HATCH_PITCH = 26
const HATCH_LINE = 9
const HATCH_ANGLE = 45

/** The bare anatomy drawing for one side. */
export function BodyDrawing({ side, colorBySlug, hatchedSlugs, className, hasOutline = true, bodyColor = DIAGRAM_COLORS.body, selectableSlugs, onSelectSlug }: BodySvgProps) {
  const { parts, outline, viewBox } = SIDES[side === 'most' ? sideWithMost(colorBySlug.keys()) : side]
  const hatchId = useId()
  const hasHatch = parts.some((part) => hatchedSlugs?.has(part.slug))
  return (
    <svg viewBox={viewBox} aria-hidden="true" className={className}>
      {hasHatch && (
        <defs>
          <pattern id={hatchId} patternUnits="userSpaceOnUse" width={HATCH_PITCH} height={HATCH_PITCH} patternTransform={`rotate(${HATCH_ANGLE})`}>
            <rect width={HATCH_PITCH} height={HATCH_PITCH} fill={DIAGRAM_COLORS.hatchBase} />
            <rect width={HATCH_LINE} height={HATCH_PITCH} fill={DIAGRAM_COLORS.full} />
          </pattern>
        </defs>
      )}
      {hasOutline && (
        <path d={outline} fill="none" stroke={DIAGRAM_COLORS.outline} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      )}
      {parts.map((part) => {
        const isHatched = hatchedSlugs?.has(part.slug) ?? false
        const fill = colorBySlug.get(part.slug) ?? (part.slug === 'hair' ? DIAGRAM_COLORS.hair : bodyColor)
        const isSelectable = onSelectSlug !== undefined && (selectableSlugs?.has(part.slug) ?? false)
        return (
          <g
            key={part.slug}
            data-slug={isSelectable ? part.slug : undefined}
            onClick={isSelectable ? () => onSelectSlug(part.slug) : undefined}
            style={isSelectable ? { cursor: 'pointer' } : undefined}
            fill={isHatched ? `url(#${hatchId})` : fill}
            stroke={isHatched ? DIAGRAM_COLORS.full : undefined}
            strokeWidth={isHatched ? 1 : undefined}
            className="transition-[fill] duration-300"
          >
            {part.paths.map((path) => (
              <path key={path} d={path} vectorEffect={isHatched ? 'non-scaling-stroke' : undefined} />
            ))}
          </g>
        )
      })}
    </svg>
  )
}
