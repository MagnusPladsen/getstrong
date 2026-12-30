import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Muscle } from '@/db/types'
import { readStoredTheme } from '@/theme/use-theme'
import { BodySvg } from './BodyFigure'
import { hasExerciseFigure } from './exercise-figures'
import thumbIds from './exercise-thumbs.json'
import { FigureImage } from './FigureImage'
import { FIGURE_GREYS } from './figure-colors'
import { figureLayout, figureSetOf } from './figure-url'
import { DIAGRAM_COLORS, MUSCLE_TO_DIAGRAM } from './muscles'

const THUMB_IDS = new Set<string>(thumbIds)
const THUMB_BODY_COLOR = 'color-mix(in srgb, var(--foreground) 30%, transparent)'

function MuscleThumb({ muscles, frame }: { muscles: Muscle[]; frame: string }) {
  const slugs = muscles.flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle])
  const colorBySlug = new Map(slugs.map((slug) => [slug, DIAGRAM_COLORS.full]))
  return (
    <span aria-hidden="true" className={cn(frame, 'flex items-center justify-center bg-muted p-1')}>
      <BodySvg side="most" colorBySlug={colorBySlug} hasOutline={false} bodyColor={THUMB_BODY_COLOR} className="h-full w-auto" />
    </span>
  )
}

/** The exercise's own how-to figure, cropped to the person in the end pose, on the figure's tile colour. */
function FigureThumb({ exerciseId, frame }: { exerciseId: string; frame: string }) {
  return (
    <span aria-hidden="true" className={cn(frame, 'block')} style={{ backgroundColor: FIGURE_GREYS[figureSetOf(readStoredTheme())].tile }}>
      <FigureImage exerciseId={exerciseId} crop={figureLayout(exerciseId).thumb} isLazy className="size-full" />
    </span>
  )
}

interface ExerciseThumbProps {
  exerciseId: string
  name: string
  /** Primary muscles; drawn on a small body figure when there is neither a photo nor a how-to figure. */
  muscles?: Muscle[]
  className?: string
}

export function ExerciseThumb({ exerciseId, name, muscles = [], className }: ExerciseThumbProps) {
  const [hasFailed, setHasFailed] = useState(false)
  const frame = cn('size-11 shrink-0 overflow-hidden rounded-lg', className)
  if (THUMB_IDS.has(exerciseId) && !hasFailed) {
    return (
      <img
        src={`/exercise-thumbs/${exerciseId}.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setHasFailed(true)}
        className={cn(frame, 'bg-muted object-cover')}
      />
    )
  }
  if (hasExerciseFigure(exerciseId)) return <FigureThumb exerciseId={exerciseId} frame={frame} />
  if (muscles.length > 0) return <MuscleThumb muscles={muscles} frame={frame} />
  return (
    <span aria-hidden="true" className={cn(frame, 'flex items-center justify-center bg-muted font-display text-lg font-bold text-primary')}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
