import { t } from '@/i18n/translate'

const ALERT_THROTTLE_MS = 3000

export function describeFailure(reason: unknown): string {
  const name = reason instanceof Error || reason instanceof DOMException ? reason.name : ''
  return name === 'QuotaExceededError' ? t('common.errors.storageFull') : t('common.errors.generic')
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
