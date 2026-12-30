import { useId } from 'react'
import {
  BODY_BACK,
  BODY_BACK_OUTLINE,
  BODY_BACK_VIEWBOX,
  BODY_FRONT,
  BODY_FRONT_OUTLINE,
  BODY_FRONT_VIEWBOX,
} from './body-paths'
import { DIAGRAM_COLORS } from './muscles'
import { t } from '@/i18n/translate'

export type BodySide = 'front' | 'back'

const SIDES = {
  front: { parts: BODY_FRONT, outline: BODY_FRONT_OUTLINE, viewBox: BODY_FRONT_VIEWBOX },
  back: { parts: BODY_BACK, outline: BODY_BACK_OUTLINE, viewBox: BODY_BACK_VIEWBOX },
}

/** Stripe spacing and width of a hatched muscle, in drawing units (the body is 650 units wide). */
const HATCH_PITCH = 26
const HATCH_LINE = 9
const HATCH_ANGLE = 45

interface BodyFigureProps {
  side: BodySide
  /** Fill per diagram slug (e.g. "chest"); unlisted parts use the body colour. */
  colorBySlug: Map<string, string>
  /** Slugs drawn striped with an outline instead of a flat fill, so they differ from the solid ones by more than shade. */
  hatchedSlugs?: ReadonlySet<string>
}

interface BodySvgProps extends BodyFigureProps {
  className?: string
  hasOutline?: boolean
  bodyColor?: string
}

/** The bare anatomy drawing for one side. */
export function BodySvg({ side, colorBySlug, hatchedSlugs, className, hasOutline = true, bodyColor = DIAGRAM_COLORS.body }: BodySvgProps) {
  const { parts, outline, viewBox } = SIDES[side]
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
        return (
          <g
            key={part.slug}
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

/** One side of the anatomy drawing, with a caption. Decorative: callers describe the muscles in text. */
export function BodyFigure({ side, colorBySlug, hatchedSlugs }: BodyFigureProps) {
  return (
    <figure aria-hidden="true" className="flex w-32 flex-col items-center gap-2 sm:w-36">
      <BodySvg side={side} colorBySlug={colorBySlug} hatchedSlugs={hatchedSlugs} className="h-auto w-full overflow-visible" />
      <figcaption className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{side === 'front' ? t('exercises.diagram.front') : t('exercises.diagram.back')}</figcaption>
    </figure>
  )
}
