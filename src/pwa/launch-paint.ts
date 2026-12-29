/**
 * Remembers the active theme's page colours, so the next launch can paint them before any app code has loaded.
 * The small script in `index.html` reads this same key: without it every launch starts in the default
 * dark colours and then jumps to the chosen theme.
 */
export const LAUNCH_PAINT_KEY = 'gs-launch-paint'

export interface LaunchPaint {
  bg: string
  surface: string
  border: string
  scheme: string
}

type PaintStorage = Pick<Storage, 'getItem' | 'setItem'>

/** The colours the theme has set on the root element, or undefined when no theme is applied yet. */
export function readLaunchPaint(root: HTMLElement): LaunchPaint | undefined {
  const bg = root.style.getPropertyValue('--gs-bg').trim()
  const surface = root.style.getPropertyValue('--gs-surface').trim()
  const border = root.style.getPropertyValue('--gs-border').trim()
  if (!bg || !surface || !border) return undefined
  return { bg, surface, border, scheme: root.style.colorScheme || 'dark' }
}

function storePaint(root: HTMLElement, storage: PaintStorage): void {
  const paint = readLaunchPaint(root)
  if (!paint) return
  const serialized = JSON.stringify(paint)
  try {
    if (storage.getItem(LAUNCH_PAINT_KEY) !== serialized) storage.setItem(LAUNCH_PAINT_KEY, serialized)
  } catch {
    // Storage is unavailable (private mode); the next launch starts in the default colours.
  }
}

/** Stores the current theme colours for the next launch, and again whenever the theme changes. Returns a stop function. */
export function rememberLaunchPaint(root: HTMLElement = document.documentElement, storage: PaintStorage = window.localStorage): () => void {
  storePaint(root, storage)
  const observer = new MutationObserver(() => storePaint(root, storage))
  observer.observe(root, { attributes: true, attributeFilter: ['style'] })
  return () => observer.disconnect()
}
