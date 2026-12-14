import { THEMES, type ThemeName } from './themes'

export const THEME_STORAGE_KEY = 'gs-theme'

const DONE_TINT_PERCENT_DARK = 14
const DONE_TINT_PERCENT_LIGHT = 10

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
  root.style.colorScheme = isLight ? 'light' : 'dark'
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', colors.bg)
  document
    .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    ?.setAttribute('content', isLight ? 'default' : 'black-translucent')
}
