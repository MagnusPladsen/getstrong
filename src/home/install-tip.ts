import { detectInstallPlatform, readPlatformSignals } from '@/pwa/install-platform'

const DISMISSED_KEY = 'getstrong.installCardDismissed'

function isDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissInstallTip(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Without storage the card simply shows again next time.
  }
}

/** The install tip shows on a phone browser until it is installed or dismissed. */
export function shouldShowInstallTip(): boolean {
  const platform = detectInstallPlatform(readPlatformSignals())
  return (platform === 'ios' || platform === 'android') && !isDismissed()
}
