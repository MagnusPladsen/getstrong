import { useSyncExternalStore } from 'react'

interface WaitingUpdate {
  /** Switches to the downloaded version now. */
  apply: () => void
}

let waiting: WaitingUpdate | undefined
let isDismissed = false
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The update gate reports here: a downloaded version is held back by an open workout, or no longer is. */
export function setWaitingUpdate(next: WaitingUpdate | undefined): void {
  waiting = next
  emit()
}

/** Hides the banner until the app is opened again. The update still goes in by itself later. */
export function dismissWaitingUpdate(): void {
  isDismissed = true
  emit()
}

/** Applies the held update at once. The page reloads when the new version takes over. */
export function applyWaitingUpdate(): void {
  waiting?.apply()
}

/** True while a new version is downloaded, held back by an open workout, and the person has not waved it away. */
export function useIsUpdateWaiting(): boolean {
  return useSyncExternalStore(subscribe, () => waiting !== undefined && !isDismissed)
}

/** For tests: back to a fresh launch. */
export function resetWaitingUpdate(): void {
  waiting = undefined
  isDismissed = false
  emit()
}
