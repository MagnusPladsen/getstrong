const LAST_RELOAD_KEY = 'gs-stale-chunk-reload-at'
const RELOAD_COOLDOWN_MS = 60_000

type ReloadStorage = Pick<Storage, 'getItem' | 'setItem'>

/** Reloads the app when a code chunk from an older deploy is gone, at most once a minute so a real outage can't loop. */
export function createStaleChunkHandler(storage: ReloadStorage, reload: () => void, now: () => number = Date.now) {
  return (event: Event): void => {
    const lastReloadAt = Number(storage.getItem(LAST_RELOAD_KEY) ?? Number.NEGATIVE_INFINITY)
    if (now() - lastReloadAt < RELOAD_COOLDOWN_MS) return
    storage.setItem(LAST_RELOAD_KEY, String(now()))
    event.preventDefault()
    reload()
  }
}

export function reloadOnStaleChunk(): void {
  window.addEventListener('vite:preloadError', createStaleChunkHandler(window.sessionStorage, () => window.location.reload()))
}
