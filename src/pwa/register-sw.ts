import { liveQuery } from 'dexie'
import { registerSW } from 'virtual:pwa-register'
import { db } from '@/db/db'
import { getActiveSession } from '@/session/session-repo'
import { createUpdateGate } from './update-gate'

export function registerServiceWorker() {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => gate.requestUpdate(),
  })
  const gate = createUpdateGate(() => void updateSW(true))

  liveQuery(() => getActiveSession(db)).subscribe({
    next: (session) => gate.reportActiveSession(session !== undefined),
    error: (error: unknown) => console.error('Active session watch failed', error),
  })
}
