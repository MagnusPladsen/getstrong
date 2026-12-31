/**
 * An installed iPhone app can open with the page laid out against a viewport that is too short, so the
 * tab bar sits above the bottom edge until something makes Safari measure again (a rotation, a keyboard).
 * A scroll also fixes it, so this re-declares the viewport and, at the top of the page, scrolls one pixel
 * and back. Until that works, the bottom bars are moved down by the measured gap. Done a few times after launch and whenever the app comes back to the front; in a browser tab
 * it does nothing.
 */
const SETTLE_DELAYS_MS = [0, 120, 400, 1000]
/** A real gap is about the height of the status bar. Anything larger is something else (a split view, a keyboard). */
const MAX_LAUNCH_GAP_PX = 120

/**
 * How far short of the screen the viewport is. With `viewport-fit=cover` and a translucent status bar an
 * installed app covers the whole screen, so any difference is the launch fault. The bottom bars move down
 * by `--gs-launch-gap` (see `index.css`) until Safari measures again and this goes back to zero.
 */
export function measureLaunchGap(): number {
  const isPortrait = window.innerHeight >= window.innerWidth
  const screenHeight = isPortrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width)
  const gap = Math.round(screenHeight - window.innerHeight)
  return gap > 0 && gap <= MAX_LAUNCH_GAP_PX ? gap : 0
}

function applyLaunchGap() {
  document.documentElement.style.setProperty('--gs-launch-gap', `${measureLaunchGap()}px`)
}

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
  const root = document.documentElement
  const minHeight = root.style.minHeight
  if (wasAtTop) {
    // A short page (Home) cannot scroll, so the nudge would do nothing: give it two pixels of room first.
    root.style.minHeight = 'calc(100% + 2px)'
    window.scrollTo(0, 1)
  }
  requestAnimationFrame(() => {
    meta.content = content
    if (wasAtTop) {
      if (window.scrollY <= 1) window.scrollTo(0, 0)
      root.style.minHeight = minHeight
    }
    window.dispatchEvent(new Event('resize'))
    applyLaunchGap()
  })
}

export function settleStandaloneViewport() {
  if (!isStandalone()) return
  const settle = () => SETTLE_DELAYS_MS.forEach((delay) => window.setTimeout(remeasure, delay))
  settle()
  applyLaunchGap()
  window.addEventListener('resize', applyLaunchGap)
  window.addEventListener('scroll', applyLaunchGap, { passive: true })
  window.addEventListener('pageshow', settle)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') settle()
  })
}
