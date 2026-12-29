export type HapticKind = 'light' | 'success' | 'warning'

const VIBRATION_MS: Record<HapticKind, number | number[]> = {
  light: 10,
  success: [12, 60, 18],
  warning: [20, 40, 20],
}

/** iPhone has no vibration API, but toggling a native switch gives one system tick (iOS 17.4 and later). */
function tickNativeSwitch() {
  const label = document.createElement('label')
  label.setAttribute('aria-hidden', 'true')
  label.style.display = 'none'
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('switch', '')
  label.append(input)
  document.head.append(label)
  label.click()
  label.remove()
}

function isIos(): boolean {
  return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
}

/** A short tap you can feel, for a set ticked off or a swipe crossing its point of no return. Silent where unsupported. */
export function haptic(kind: HapticKind = 'light'): void {
  try {
    if (typeof navigator.vibrate === 'function' && navigator.vibrate(VIBRATION_MS[kind])) return
    if (isIos()) tickNativeSwitch()
  } catch {
    // Haptics are a nicety; never let them break the action they decorate.
  }
}
