import { THEMES, type ThemeName } from './themes'

export const THEME_STORAGE_KEY = 'gs-theme'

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
  root.style.colorScheme = isLight ? 'light' : 'dark'
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', colors.bg)
}
