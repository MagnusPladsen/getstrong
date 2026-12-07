import { liveQuery } from 'dexie'
import { registerSW } from 'virtual:pwa-register'
import { db } from '@/db/db'
import { getActiveSession } from '@/session/session-repo'
import { createUpdateGate } from './update-gate'

export function registerServiceWorker() {
  let hasActiveSession = false
  let gate: ReturnType<typeof createUpdateGate> | undefined

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => gate?.requestUpdate(hasActiveSession),
  })
  gate = createUpdateGate(() => void updateSW(true))

  liveQuery(() => getActiveSession(db)).subscribe({
    next: (session) => {
      hasActiveSession = session !== undefined
      gate?.reportActiveSession(hasActiveSession)
    },
    error: (error: unknown) => console.error('Active session watch failed', error),
  })
}
