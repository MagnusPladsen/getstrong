import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Muscle } from '@/db/types'
import { BodySvg, type BodySide } from './BodyFigure'
import { BODY_BACK, BODY_FRONT } from './body-paths'
import thumbIds from './exercise-thumbs.json'
import { DIAGRAM_COLORS, MUSCLE_TO_DIAGRAM } from './muscles'

const THUMB_IDS = new Set<string>(thumbIds)
const THUMB_BODY_COLOR = 'color-mix(in srgb, var(--foreground) 30%, transparent)'
const BACK_SLUGS = new Set(BODY_BACK.map((part) => part.slug))
const FRONT_SLUGS = new Set(BODY_FRONT.map((part) => part.slug))

function pickSide(slugs: string[]): BodySide {
  const backCount = slugs.filter((slug) => BACK_SLUGS.has(slug)).length
  const frontCount = slugs.filter((slug) => FRONT_SLUGS.has(slug)).length
  return backCount > frontCount ? 'back' : 'front'
}

function MuscleThumb({ muscles, frame }: { muscles: Muscle[]; frame: string }) {
  const slugs = muscles.flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle])
  const colorBySlug = new Map(slugs.map((slug) => [slug, DIAGRAM_COLORS.full]))
  return (
    <span aria-hidden="true" className={cn(frame, 'flex items-center justify-center bg-muted p-1')}>
      <BodySvg side={pickSide(slugs)} colorBySlug={colorBySlug} hasOutline={false} bodyColor={THUMB_BODY_COLOR} className="h-full w-auto" />
    </span>
  )
}

interface ExerciseThumbProps {
  exerciseId: string
  name: string
  /** Primary muscles; drawn on a small body figure when there is no photo. */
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
  if (muscles.length > 0) return <MuscleThumb muscles={muscles} frame={frame} />
  return (
    <span aria-hidden="true" className={cn(frame, 'flex items-center justify-center bg-muted font-display text-lg font-bold text-primary')}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
