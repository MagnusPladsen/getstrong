const LAST_RELOAD_KEY = 'gs-stale-chunk-reload-at'
const RELOAD_COOLDOWN_MS = 60_000

type ReloadStorage = Pick<Storage, 'getItem' | 'setItem'>

let backgroundLoadCount = 0

/** Runs a load nobody is waiting for, like fetching a page's code ahead of time. If it fails, nothing happens and the app is not reloaded. */
export async function loadInBackground(load: () => Promise<unknown>): Promise<void> {
  backgroundLoadCount += 1
  try {
    await load()
  } catch {
    // The page loads again, and reports its own error, when someone opens it.
  } finally {
    backgroundLoadCount -= 1
  }
}

function isBackgroundLoadRunning(): boolean {
  return backgroundLoadCount > 0
}

/**
 * Reloads the app when a code chunk from an older deploy is gone, at most once a minute so a real outage can't loop.
 * While `isPaused` says so, the failure is swallowed instead: a background load must never reload the app under the person using it.
 */
export function createStaleChunkHandler(storage: ReloadStorage, reload: () => void, now: () => number = Date.now, isPaused: () => boolean = () => false) {
  return (event: Event): void => {
    if (isPaused()) {
      event.preventDefault()
      return
    }
    const lastReloadAt = Number(storage.getItem(LAST_RELOAD_KEY) ?? Number.NEGATIVE_INFINITY)
    if (now() - lastReloadAt < RELOAD_COOLDOWN_MS) return
    storage.setItem(LAST_RELOAD_KEY, String(now()))
    event.preventDefault()
    reload()
  }
}

export function reloadOnStaleChunk(): void {
  window.addEventListener('vite:preloadError', createStaleChunkHandler(window.sessionStorage, () => window.location.reload(), Date.now, isBackgroundLoadRunning))
}
