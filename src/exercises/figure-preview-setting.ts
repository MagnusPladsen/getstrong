import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'gs-figure-preview-hidden'
const listeners = new Set<() => void>()

function isHidden(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/** Shows or hides the small start and end drawing on the exercise you are on, and remembers it on this device. */
export function setFigurePreviewHidden(isHiddenNow: boolean): void {
  try {
    if (isHiddenNow) localStorage.setItem(STORAGE_KEY, '1')
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Without storage the choice lasts until the page is closed, which the listeners below still see.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether the person has hidden the drawing on the workout card. */
export function useIsFigurePreviewHidden(): boolean {
  return useSyncExternalStore(subscribe, isHidden)
}
