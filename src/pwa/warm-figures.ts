import figureIds from '@/exercises/exercise-figures.json'
import type { FigureSet } from '@/exercises/figure-colors'
import { figureSetOf, figureUrl } from '@/exercises/figure-url'
import { readStoredTheme } from '@/theme/use-theme'

export const FIGURE_CACHE = 'gs-figures'
/** Older versions remembered here which app version had fetched each set; the address of a figure now says which drawing it is. */
const OLD_WARMED_KEYS = ['gs-figures-warmed:dark', 'gs-figures-warmed:light']
const START_DELAY_MS = 8000
const THEME_SWITCH_DELAY_MS = 1500
const PARALLEL = 4
const FIGURE_SETS: FigureSet[] = ['dark', 'light']

function forgetOldKeys(): void {
  try {
    for (const key of OLD_WARMED_KEYS) localStorage.removeItem(key)
  } catch {
    // Storage unavailable: nothing to tidy.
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

const addressOf = (url: string) => {
  const { pathname, search } = new URL(url, location.origin)
  return pathname + search
}

async function warmSet(set: FigureSet): Promise<number> {
  const cache = await caches.open(FIGURE_CACHE)
  const requests = await cache.keys()
  const cached = new Set(requests.map((request) => addressOf(request.url)))
  // A figure's address carries the name of its drawing, so a figure that was redrawn is simply one that is
  // missing: only those are fetched after an update, not the whole set.
  const wanted = figureIds.map((id) => figureUrl(id, set)).filter((url) => !cached.has(url))
  const isComplete = wanted.length === 0 || (await fetchAll(wanted, { priority: 'low' }))
  // Old drawings would fill the cache until its newest entries were pushed out: drop what no set shows any more.
  if (isComplete) {
    const current = new Set(FIGURE_SETS.flatMap((each) => figureIds.map((id) => figureUrl(id, each))))
    await Promise.all(requests.filter((request) => !current.has(addressOf(request.url))).map((request) => cache.delete(request)))
    forgetOldKeys()
  }
  return wanted.length
}

/**
 * The how-to figures are not part of the app download any more: 300 files made every update slow enough that
 * phones stayed on an old version. They are fetched here instead, quietly after launch, so they still work in
 * a gym without signal. Only the set the theme shows (dark or light) is fetched; the other one follows when
 * the theme changes; every theme of a kind shares one set, which the app repaints in the theme's accent.
 * The service worker keeps whatever passes through it.
 */
export async function warmFigures(): Promise<number> {
  if (!('caches' in window) || !navigator.serviceWorker?.controller || !navigator.onLine || isSavingData()) return 0
  const set = figureSetOf(readStoredTheme())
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
