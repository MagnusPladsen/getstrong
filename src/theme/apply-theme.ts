import { THEMES, type ThemeName } from './themes'

export const THEME_STORAGE_KEY = 'gs-theme'

const DONE_TINT_PERCENT_DARK = 14
const DONE_TINT_PERCENT_LIGHT = 10
/** Red for words such as "Delete workout": readable (4.5:1 or more) on the theme's page and card colours. */
const DANGER_TEXT_ON_DARK = '#FF7073'
const DANGER_TEXT_ON_LIGHT = '#C8000A'
/**
 * The band behind the phone's clock and battery on a light theme. An installed iPhone app draws them in white
 * (the status bar style is read once, from `index.html`), so a light page behind them would hide them.
 * The rule that paints the band is in `index.html`, so it is there from the first frame.
 */
export const STATUS_BAR_VARIABLE = '--gs-status-bar'
export const STATUS_BAR_ON_LIGHT = '#0A0A0A'

function buildDoneTint(accent: string, isLight: boolean): string {
  const percent = isLight ? DONE_TINT_PERCENT_LIGHT : DONE_TINT_PERCENT_DARK
  return `color-mix(in srgb, ${accent} ${percent}%, transparent)`
}

export function applyTheme(name: ThemeName, root: HTMLElement = document.documentElement): void {
  const { colors, isLight } = THEMES[name]
  root.style.setProperty('--gs-bg', colors.bg)
  root.style.setProperty('--gs-surface', colors.surface)
  root.style.setProperty('--gs-surface-2', colors.surface2)
  root.style.setProperty('--gs-border', colors.border)
  root.style.setProperty('--gs-text', colors.text)
  root.style.setProperty('--gs-muted', colors.muted)
  root.style.setProperty('--gs-accent', colors.accent)
  root.style.setProperty('--gs-on-accent', colors.onAccent)
  root.style.setProperty('--gs-rest', colors.rest)
  root.style.setProperty('--gs-on-rest', colors.onRest)
  root.style.setProperty('--gs-done-tint', buildDoneTint(colors.accent, isLight))
  root.style.setProperty('--gs-danger-text', isLight ? DANGER_TEXT_ON_LIGHT : DANGER_TEXT_ON_DARK)
  root.style.colorScheme = isLight ? 'light' : 'dark'
  if (isLight) root.style.setProperty(STATUS_BAR_VARIABLE, STATUS_BAR_ON_LIGHT)
  else root.style.removeProperty(STATUS_BAR_VARIABLE)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', colors.bg)
  document
    .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    ?.setAttribute('content', isLight ? 'default' : 'black-translucent')
}
