import { useSyncExternalStore, type ComponentType } from 'react'
import type { BodySide, BodySvgProps } from './BodyFigure'

/** The drawing's frame per side, as in `body-paths.ts`: the placeholder uses it to take up the same room. */
export const BODY_VIEWBOX: Record<BodySide, string> = { front: '40 86 650 1275', back: '760 86 650 1275' }

type Drawing = ComponentType<BodySvgProps>
let drawing: Drawing | undefined
let loading: Promise<void> | undefined
const listeners = new Set<() => void>()

/**
 * Fetches the drawing (path data and all, about 60 kB) once. It is kept out of the first screen's
 * code: until it has arrived, `BodySvg` shows an empty frame of the same size, so nothing moves.
 */
export function loadBodyDrawing(): Promise<void> {
  loading ??= import('./BodyDrawing').then(
    (module) => {
      drawing = module.BodyDrawing
      for (const listener of listeners) listener()
    },
    () => {
      // Offline with the file not yet stored: the frame stays empty, and the next figure tries again.
      loading = undefined
    },
  )
  return loading
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  void loadBodyDrawing()
  return () => listeners.delete(listener)
}

/** The drawing component once it has arrived, undefined until then. Asking for it starts the download. */
export function useBodyDrawing(): Drawing | undefined {
  return useSyncExternalStore(subscribe, () => drawing, () => undefined)
}
