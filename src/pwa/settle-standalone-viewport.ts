/**
 * An installed iPhone app can open with the page laid out against a viewport that is too short, so the
 * tab bar sits above the bottom edge until something makes Safari measure again (a rotation, a keyboard).
 * A scroll also fixes it, so this re-declares the viewport and, at the top of the page, scrolls one pixel
 * and back. Done a few times after launch and whenever the app comes back to the front; in a browser tab
 * it does nothing.
 */
const SETTLE_DELAYS_MS = [0, 120, 400, 1000]

function isStandalone(): boolean {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean }
  return standaloneNavigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true
}

function remeasure() {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (!meta) return
  const content = meta.content
  meta.content = `${content}, minimum-scale=1`
  const wasAtTop = window.scrollY === 0
  if (wasAtTop) window.scrollTo(0, 1)
  requestAnimationFrame(() => {
    meta.content = content
    if (wasAtTop && window.scrollY <= 1) window.scrollTo(0, 0)
    window.dispatchEvent(new Event('resize'))
  })
}

export function settleStandaloneViewport() {
  if (!isStandalone()) return
  const settle = () => SETTLE_DELAYS_MS.forEach((delay) => window.setTimeout(remeasure, delay))
  settle()
  window.addEventListener('pageshow', settle)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') settle()
  })
}
