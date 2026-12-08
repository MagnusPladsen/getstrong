const GENERIC_FAILURE_MESSAGE = 'Something went wrong and your last change may not be saved. Please try again.'
const STORAGE_FULL_MESSAGE = 'Your device is out of storage, so changes could not be saved. Free up some space and try again.'
const ALERT_THROTTLE_MS = 3000

export function describeFailure(reason: unknown): string {
  const name = reason instanceof Error || reason instanceof DOMException ? reason.name : ''
  return name === 'QuotaExceededError' ? STORAGE_FULL_MESSAGE : GENERIC_FAILURE_MESSAGE
}

export function createUnhandledRejectionReporter(now: () => number = Date.now) {
  let lastAlertAt = Number.NEGATIVE_INFINITY
  return (event: PromiseRejectionEvent) => {
    console.error('Unhandled rejection', event.reason)
    if (now() - lastAlertAt < ALERT_THROTTLE_MS) return
    lastAlertAt = now()
    window.alert(describeFailure(event.reason))
  }
}

export function reportUnhandledRejections(): void {
  window.addEventListener('unhandledrejection', createUnhandledRejectionReporter())
}
