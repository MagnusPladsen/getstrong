import { useSyncExternalStore } from 'react'
import { hasInstallPrompt, promptInstall, subscribeToInstallPrompt } from './install-prompt-store'

export function useInstallPrompt(): { canPrompt: boolean; promptInstall: () => Promise<void> } {
  const canPrompt = useSyncExternalStore(subscribeToInstallPrompt, hasInstallPrompt, () => false)
  return { canPrompt, promptInstall }
}
