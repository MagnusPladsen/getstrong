import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { loadInBackground } from '@/pwa/stale-chunk-reload'

type PageLoader = () => Promise<{ default: ComponentType }>

/** Launch comes first: nothing is fetched ahead until the first screen has had time to load its data and draw. */
const START_DELAY_MS = 2000
const IDLE_TIMEOUT_MS = 2000
/** Safari has no requestIdleCallback; a short pause between pages keeps taps and scrolling smooth there too. */
const FALLBACK_PAUSE_MS = 120

const pageLoaders: PageLoader[] = []

/** Like `lazy`, and remembers the page so `preloadPages` can fetch its code before the first visit. */
export function lazyPage(load: PageLoader): LazyExoticComponent<ComponentType> {
  pageLoaders.push(load)
  return lazy(load)
}

function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => resolve(), { timeout: IDLE_TIMEOUT_MS })
    else setTimeout(resolve, FALLBACK_PAUSE_MS)
  })
}

function wait(durationMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMs))
}

function isSavingData(): boolean {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}

let hasStartedPreload = false

/**
 * Loads every page's code in the background, one page per idle moment, in the order the pages were declared.
 * After that the first visit to a page is as fast as the second. The service worker has the files already, so this is cheap.
 */
export async function preloadPages(): Promise<void> {
  if (hasStartedPreload || isSavingData()) return
  hasStartedPreload = true
  await wait(START_DELAY_MS)
  for (const load of pageLoaders) {
    await whenIdle()
    await loadInBackground(load)
  }
}
