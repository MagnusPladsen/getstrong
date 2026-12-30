import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { figureLayout, type Crop } from './figure-url'
import { useFigureSrc } from './use-figure-src'

interface FigureImageProps {
  exerciseId: string
  /** The part of the figure file to show; the whole file when left out. */
  crop?: Crop
  alt?: string
  /** Sizes the box. Its shape comes from the crop, so the room is kept before the file has loaded. */
  className?: string
  isLazy?: boolean
}

const percent = (share: number) => `${Math.round(share * 10000) / 100}%`

/**
 * A figure, or one part of it, in a box of that part's shape. The file is laid behind a window: one
 * file serves the two poses side by side, one pose alone and the thumbnail.
 */
export function FigureImage({ exerciseId, crop, alt = '', className, isLazy = false }: FigureImageProps) {
  const src = useFigureSrc(exerciseId)
  const { width, height } = figureLayout(exerciseId)
  const [x, y, cropWidth, cropHeight] = crop ?? [0, 0, width, height]
  const placed: CSSProperties = { left: percent(-x / cropWidth), top: percent(-y / cropHeight), width: percent(width / cropWidth), height: percent(height / cropHeight) }
  return (
    <span className={cn('relative block overflow-hidden', className)} style={{ aspectRatio: `${cropWidth} / ${cropHeight}` }}>
      {src && <img src={src} alt={alt} decoding="async" loading={isLazy ? 'lazy' : undefined} draggable={false} className="absolute max-w-none" style={placed} />}
    </span>
  )
}
