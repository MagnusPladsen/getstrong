const STORAGE_KEY = 'gs-how-to-seen'
const listeners = new Set<() => void>()

/** Whether the how-to sheet has been opened on this device, or its hint was dismissed. */
export function hasSeenHowTo(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return true
  }
}

/** Remembers that the person has found the how-to sheet, so the hint about it stops showing. */
export function markHowToSeen(): void {
  if (hasSeenHowTo()) return
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Without storage the hint is never shown in the first place.
  }
  listeners.forEach((listener) => listener())
}

/** Calls `listener` when the how-to sheet is opened for the first time. For `useSyncExternalStore`. */
export function subscribeHowToSeen(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
