const STORAGE_KEY = 'gs-picture-how-to-seen'
const listeners = new Set<() => void>()

/** Whether the person has been told, or has found out, that a picture in an exercise list opens the how-to sheet. */
export function hasSeenPictureHint(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return true
  }
}

/** Remembers that the hint about tapping a picture is no longer needed. */
export function markPictureHintSeen(): void {
  if (hasSeenPictureHint()) return
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Without storage the hint is never shown in the first place.
  }
  listeners.forEach((listener) => listener())
}

/** Calls `listener` when the hint is dismissed. For `useSyncExternalStore`. */
export function subscribePictureHintSeen(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
