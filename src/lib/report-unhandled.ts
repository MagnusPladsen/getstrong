const SAVE_FAILED_MESSAGE = "Couldn't save — please try again."
const ALERT_THROTTLE_MS = 3000

export function createUnhandledRejectionReporter(now: () => number = Date.now) {
  let lastAlertAt = Number.NEGATIVE_INFINITY
  return (event: PromiseRejectionEvent) => {
    console.error('Unhandled rejection', event.reason)
    if (now() - lastAlertAt < ALERT_THROTTLE_MS) return
    lastAlertAt = now()
    window.alert(SAVE_FAILED_MESSAGE)
  }
}

export function reportUnhandledRejections(): void {
  window.addEventListener('unhandledrejection', createUnhandledRejectionReporter())
}
