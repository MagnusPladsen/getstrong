import figureIds from '@/exercises/exercise-figures.json'
import { figureUrl } from '@/exercises/figure-url'

export const FIGURE_CACHE = 'gs-figures'
/** Remembers, per figure set, which app version last fetched every figure. */
export const WARMED_VERSION_KEY_PREFIX = 'gs-figures-warmed:'
const START_DELAY_MS = 8000
const THEME_SWITCH_DELAY_MS = 1500
const PARALLEL = 4

type FigureSet = 'dark' | 'light'

/** Which of the two figure sets the theme in use shows. */
function currentFigureSet(): FigureSet {
  return figureUrl('x').includes('/light/') ? 'light' : 'dark'
}

function readWarmedVersion(set: FigureSet): string | null {
  try {
    return localStorage.getItem(WARMED_VERSION_KEY_PREFIX + set)
  } catch {
    return null
  }
}

function storeWarmedVersion(set: FigureSet): void {
  try {
    localStorage.setItem(WARMED_VERSION_KEY_PREFIX + set, __APP_VERSION__)
  } catch {
    // Storage unavailable: the next launch fetches the set once more.
  }
}

function isSavingData(): boolean {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}

/** Fetches the urls a few at a time. False when the network gave up part way. */
async function fetchAll(urls: string[], init: RequestInit): Promise<boolean> {
  let next = 0
  let isComplete = true
  async function worker() {
    while (isComplete && next < urls.length) {
      const url = urls[next++]
      try {
        await fetch(url, init)
      } catch {
        isComplete = false // Offline or flaky: the next launch picks up where this one stopped.
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker))
  return isComplete
}

const running = new Map<FigureSet, Promise<number>>()

async function warmSet(set: FigureSet): Promise<number> {
  const cache = await caches.open(FIGURE_CACHE)
  const cached = new Set((await cache.keys()).map((request) => new URL(request.url).pathname))
  const urls = figureIds.map((id) => figureUrl(id))
  // A new app version may carry redrawn figures. The service worker only refreshes a figure when it is next
  // looked at, so after an update every figure of the set is asked for once and the cache swaps them all.
  const isNewVersion = readWarmedVersion(set) !== __APP_VERSION__
  const wanted = isNewVersion ? urls : urls.filter((url) => !cached.has(url))
  if (wanted.length === 0) return 0
  // Past the browser's own HTTP cache when refreshing, or it could hand back the old drawing for hours.
  const init: RequestInit = { priority: 'low', ...(isNewVersion ? { cache: 'no-cache' } : {}) }
  const isComplete = await fetchAll(wanted, init)
  // The set may have changed under a slow run (theme switched): only a full pass counts as warmed.
  if (isComplete) storeWarmedVersion(set)
  return wanted.length
}

/**
 * The how-to figures are not part of the app download any more: 300 files made every update slow enough that
 * phones stayed on an old version. They are fetched here instead, quietly after launch, so they still work in
 * a gym without signal. Only the set the theme shows (dark or light) is fetched; the other one follows when
 * the theme changes. The service worker keeps whatever passes through it.
 */
export async function warmFigures(): Promise<number> {
  if (!('caches' in window) || !navigator.serviceWorker?.controller || !navigator.onLine || isSavingData()) return 0
  const set = currentFigureSet()
  const inFlight = running.get(set)
  if (inFlight) return inFlight
  const run = warmSet(set).finally(() => running.delete(set))
  running.set(set, run)
  return run
}

function warmAfter(delayMs: number) {
  window.setTimeout(() => void warmFigures().catch((error: unknown) => console.error('Figure warm-up failed', error)), delayMs)
}

export function scheduleFigureWarmUp() {
  warmAfter(START_DELAY_MS)
}

/** The theme went from dark to light or back: the figures now come from the other set, so fetch that one. */
export function warmFiguresAfterThemeSwitch() {
  warmAfter(THEME_SWITCH_DELAY_MS)
}
