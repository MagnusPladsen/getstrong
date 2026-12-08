import { useState } from 'react'
import { cn } from '@/lib/utils'
import thumbIds from './exercise-thumbs.json'

const THUMB_IDS = new Set<string>(thumbIds)

interface ExerciseThumbProps {
  exerciseId: string
  name: string
  className?: string
}

export function ExerciseThumb({ exerciseId, name, className }: ExerciseThumbProps) {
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
  return (
    <span aria-hidden="true" className={cn(frame, 'flex items-center justify-center bg-muted font-display text-lg font-bold text-primary')}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
