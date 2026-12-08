interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setDeferredPrompt(event: BeforeInstallPromptEvent | null): void {
  deferredPrompt = event
  for (const listener of listeners) listener()
}

export function captureInstallPrompt(target: Window = window): void {
  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    setDeferredPrompt(event as BeforeInstallPromptEvent)
  })
  target.addEventListener('appinstalled', () => setDeferredPrompt(null))
}

export function subscribeToInstallPrompt(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function hasInstallPrompt(): boolean {
  return deferredPrompt !== null
}

export async function promptInstall(): Promise<void> {
  const event = deferredPrompt
  if (!event) return
  setDeferredPrompt(null)
  await event.prompt()
  await event.userChoice
}
