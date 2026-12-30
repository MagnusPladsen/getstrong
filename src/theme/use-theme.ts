import { useCallback, useState } from 'react'
import { applyTheme, THEME_STORAGE_KEY } from './apply-theme'
import { warmFiguresAfterThemeSwitch } from '@/pwa/warm-figures'
import { DEFAULT_THEME, isThemeName, THEMES, type ThemeName } from './themes'

export function readStoredTheme(): ThemeName {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return isThemeName(stored) ? stored : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

function storeTheme(name: ThemeName): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, name)
  } catch {
    // storage unavailable (private mode); the theme still applies for this session
  }
}

export function useTheme(): { theme: ThemeName; setTheme: (name: ThemeName) => void } {
  const [theme, setThemeState] = useState<ThemeName>(readStoredTheme)

  const setTheme = useCallback((name: ThemeName) => {
    const wasLight = THEMES[readStoredTheme()].isLight
    applyTheme(name)
    storeTheme(name)
    // The how-to figures come in a dark and a light set, and only the one in use is kept ready for the gym.
    if (THEMES[name].isLight !== wasLight) warmFiguresAfterThemeSwitch()
    setThemeState(name)
  }, [])

  return { theme, setTheme }
}
