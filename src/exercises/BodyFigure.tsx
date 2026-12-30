import { createElement } from 'react'
import { BODY_VIEWBOX, useBodyDrawing } from './body-drawing-loader'
import { t } from '@/i18n/translate'

export type BodySide = 'front' | 'back'

interface BodyFigureProps {
  side: BodySide
  /** Fill per diagram slug (e.g. "chest"); unlisted parts use the body colour. */
  colorBySlug: Map<string, string>
  /** Slugs drawn striped with an outline instead of a flat fill, so they differ from the solid ones by more than shade. */
  hatchedSlugs?: ReadonlySet<string>
}

export interface BodySvgProps extends Omit<BodyFigureProps, 'side'> {
  /** `most` picks the side that shows more of the coloured muscles. */
  side: BodySide | 'most'
  className?: string
  hasOutline?: boolean
  bodyColor?: string
  /** Parts that can be tapped. Pointer-only: the drawing stays hidden from screen readers, so offer real buttons next to it. */
  selectableSlugs?: ReadonlySet<string>
  onSelectSlug?: (slug: string) => void
}

/** The bare anatomy drawing for one side. */
export function BodySvg(props: BodySvgProps) {
  const loaded = useBodyDrawing()
  if (loaded) return createElement(loaded, props)
  return <svg viewBox={BODY_VIEWBOX[props.side === 'most' ? 'front' : props.side]} aria-hidden="true" data-body-placeholder className={props.className} />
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
