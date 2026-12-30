import figureIds from '@/exercises/exercise-figures.json'
import { figureUrl } from '@/exercises/figure-url'

export const FIGURE_CACHE = 'gs-figures'
const START_DELAY_MS = 8000
const PARALLEL = 4

/**
 * The how-to figures are not part of the app download any more: 300 files made every update slow enough that
 * phones stayed on an old version. They are fetched here instead, quietly after launch, so they still work in
 * a gym without signal. The service worker keeps whatever passes through it.
 */
export async function warmFigures(): Promise<number> {
  if (!('caches' in window) || !navigator.serviceWorker?.controller || !navigator.onLine) return 0
  const cache = await caches.open(FIGURE_CACHE)
  const cached = new Set((await cache.keys()).map((request) => new URL(request.url).pathname))
  const missing = figureIds.map((id) => figureUrl(id)).filter((url) => !cached.has(url))
  let next = 0
  async function worker() {
    while (next < missing.length) {
      const url = missing[next++]
      try {
        await fetch(url)
      } catch {
        return // Offline or flaky: the next launch picks up where this one stopped.
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker))
  return missing.length
}

export function scheduleFigureWarmUp() {
  window.setTimeout(() => void warmFigures().catch((error: unknown) => console.error('Figure warm-up failed', error)), START_DELAY_MS)
}
