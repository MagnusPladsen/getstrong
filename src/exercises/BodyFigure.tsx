import {
  BODY_BACK,
  BODY_BACK_OUTLINE,
  BODY_BACK_VIEWBOX,
  BODY_FRONT,
  BODY_FRONT_OUTLINE,
  BODY_FRONT_VIEWBOX,
} from './body-paths'
import { DIAGRAM_COLORS } from './muscles'

export type BodySide = 'front' | 'back'

const SIDES = {
  front: { parts: BODY_FRONT, outline: BODY_FRONT_OUTLINE, viewBox: BODY_FRONT_VIEWBOX },
  back: { parts: BODY_BACK, outline: BODY_BACK_OUTLINE, viewBox: BODY_BACK_VIEWBOX },
}

const SIDE_LABELS: Record<BodySide, string> = { front: 'Front', back: 'Back' }

interface BodyFigureProps {
  side: BodySide
  /** Fill per diagram slug (e.g. "chest"); unlisted parts use the body colour. */
  colorBySlug: Map<string, string>
}

/** One side of the anatomy drawing, with a caption. Decorative: callers describe the muscles in text. */
export function BodyFigure({ side, colorBySlug }: BodyFigureProps) {
  const { parts, outline, viewBox } = SIDES[side]
  return (
    <figure aria-hidden="true" className="flex w-32 flex-col items-center gap-2 sm:w-36">
      <svg viewBox={viewBox} className="h-auto w-full overflow-visible">
        <path d={outline} fill="none" stroke={DIAGRAM_COLORS.outline} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        {parts.map((part) => {
          const fill = colorBySlug.get(part.slug) ?? (part.slug === 'hair' ? DIAGRAM_COLORS.hair : DIAGRAM_COLORS.body)
          return (
            <g key={part.slug} fill={fill} className="transition-[fill] duration-300">
              {part.paths.map((path) => (
                <path key={path} d={path} />
              ))}
            </g>
          )
        })}
      </svg>
      <figcaption className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{SIDE_LABELS[side]}</figcaption>
    </figure>
  )
}
