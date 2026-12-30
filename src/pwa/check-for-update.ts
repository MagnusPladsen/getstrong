export type UpdateCheck = 'updating' | 'current' | 'unavailable'

const INSTALL_TIMEOUT_MS = 30_000

function whenInstalled(worker: ServiceWorker): Promise<boolean> {
  if (worker.state === 'installed') return Promise.resolve(true)
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), INSTALL_TIMEOUT_MS)
    worker.addEventListener('statechange', () => {
      if (worker.state !== 'installed' && worker.state !== 'redundant') return
      clearTimeout(timer)
      resolve(worker.state === 'installed')
    })
  })
}

/**
 * Asks the server for a newer build and switches to it at once. This is the manual way past the update gate,
 * for a person who wants the new version now and has said so by pressing the button.
 */
export async function checkForUpdate(reload: () => void = () => window.location.reload()): Promise<UpdateCheck> {
  if (!('serviceWorker' in navigator)) return 'unavailable'
  try {
    const registration = await navigator.serviceWorker.getRegistration()
    if (!registration) return 'unavailable'
    await registration.update()
    const worker = registration.waiting ?? registration.installing
    if (!worker) return 'current'
    if (!(await whenInstalled(worker))) return 'unavailable'
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
    worker.postMessage({ type: 'SKIP_WAITING' })
    return 'updating'
  } catch (error) {
    console.error('Update check failed', error)
    return 'unavailable'
  }
}
