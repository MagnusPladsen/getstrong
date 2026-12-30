import { useSyncExternalStore } from 'react'
import { isLocale, localeFromLanguages, type Locale } from './locales'

const STORAGE_KEY = 'gs-language'
const listeners = new Set<() => void>()

function readStoredLocale(): Locale | undefined {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isLocale(stored) ? stored : undefined
  } catch {
    return undefined
  }
}

function detectLocale(): Locale {
  return readStoredLocale() ?? localeFromLanguages(typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language])
}

let current: Locale = detectLocale()

/** True once the person has picked a language themselves; until then the app follows the phone. */
export function hasChosenLocale(): boolean {
  return readStoredLocale() !== undefined
}

export function getLocale(): Locale {
  return current
}

export function setLocale(next: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Private mode: the choice lasts until the tab closes.
  }
  if (next === current) return
  current = next
  document.documentElement.lang = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The active language; components using it re-render when the user switches. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale)
}

/** Test helper: switch language without touching storage. */
export function resetLocaleForTests(next: Locale = 'en'): void {
  current = next
  listeners.forEach((listener) => listener())
}
