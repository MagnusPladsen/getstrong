import { liveQuery } from 'dexie'
import { registerSW } from 'virtual:pwa-register'
import { db } from '@/db/db'
import { getActiveSession } from '@/session/session-repo'
import { createUpdateGate } from './update-gate'
import { setWaitingUpdate } from './waiting-update'

export function registerServiceWorker() {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => gate.requestUpdate(),
    onRegisteredSW: (_url, registration) => {
      if (!registration) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update()
      })
    },
  })
  const gate = createUpdateGate(
    () => void updateSW(true),
    (isHeld) => setWaitingUpdate(isHeld ? { apply: () => gate.applyNow() } : undefined),
  )
  // A workout left open would otherwise hold an update back for ever. Everything is saved as you go, so
  // the swap is safe once the app is in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') gate.reportHidden()
  })

  liveQuery(() => getActiveSession(db)).subscribe({
    next: (session) => gate.reportActiveSession(session !== undefined),
    error: (error: unknown) => console.error('Active session watch failed', error),
  })
}
