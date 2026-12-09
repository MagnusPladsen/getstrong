export interface ConfirmOptions {
  title: string
  message?: string
  /** Text of the button that goes ahead, e.g. "Delete workout". */
  confirmLabel: string
  /** Red confirm button for actions that remove something. Defaults to true. */
  isDestructive?: boolean
}

type ConfirmRequest = ConfirmOptions & { resolve: (isConfirmed: boolean) => void }
type ConfirmListener = (request: ConfirmRequest) => void

let listener: ConfirmListener | undefined

/** Called by the mounted ConfirmHost so `confirmAction` can show the app's own dialog. */
export function setConfirmListener(next: ConfirmListener | undefined): void {
  listener = next
}

/** Asks "Are you sure?" in the app's dialog; resolves true when the person goes ahead. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  if (!listener) return Promise.resolve(window.confirm([options.title, options.message].filter(Boolean).join('\n\n')))
  const show = listener
  return new Promise((resolve) => show({ ...options, resolve }))
}
