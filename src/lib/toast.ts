export interface ToastAction {
  label: string
  onSelect: () => void
}

export interface ToastOptions {
  message: string
  /** One follow-up, e.g. "Undo" or "View". */
  action?: ToastAction
  /** How long it stays. Defaults to 4 s, or 6 s with an action. */
  durationMs?: number
}

export interface Toast extends ToastOptions {
  id: number
}

type ToastListener = (toast: Toast | undefined) => void

let listener: ToastListener | undefined
let nextId = 1

/** Called by the mounted ToastHost so `showToast` has somewhere to render. */
export function setToastListener(next: ToastListener | undefined): void {
  listener = next
}

/** Shows a short message above the tab bar that goes away by itself. A new toast replaces the one showing. */
export function showToast(options: ToastOptions | string): void {
  const toast = typeof options === 'string' ? { message: options } : options
  listener?.({ ...toast, id: nextId++ })
}

export function dismissToast(): void {
  listener?.(undefined)
}
