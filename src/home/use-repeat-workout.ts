import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { haptic } from '@/lib/haptics'
import { showToast } from '@/lib/toast'
import { getActiveSession, startSession } from '@/session/session-repo'

/** Returns a function that starts a copy of a finished workout and opens it, or says why it can't. */
export function useRepeatWorkout(): (sessionId: string) => void {
  const navigate = useNavigate()
  const isStarting = useRef(false)

  async function repeat(sessionId: string) {
    if (isStarting.current) return
    isStarting.current = true
    try {
      if (await getActiveSession(db)) {
        showToast({
          message: t('history.detail.finishFirst'),
          action: { label: t('history.detail.openWorkout'), onSelect: () => void navigate('/workout') },
        })
        return
      }
      await startSession(db, { repeatSessionId: sessionId })
      haptic('light')
      void navigate('/workout')
    } finally {
      isStarting.current = false
    }
  }

  return (sessionId) => void repeat(sessionId)
}
