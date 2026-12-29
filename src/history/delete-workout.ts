import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { confirmAction } from '@/lib/confirm-action'
import { deleteSession } from '@/session/session-repo'
import { describeDeletionImpact, loadSessionDeletionImpact } from '@/xp/deletion-impact'

/** Asks before deleting a finished workout, naming the XP and badges it takes away. Resolves true once it is deleted. */
export async function confirmDeleteWorkout(sessionId: string): Promise<boolean> {
  const impact = describeDeletionImpact(await loadSessionDeletionImpact(db, sessionId))
  const isConfirmed = await confirmAction({
    title: t('history.detail.deleteTitle'),
    message: [impact, t('history.detail.cannotUndo')].filter(Boolean).join('\n\n'),
    confirmLabel: t('history.detail.delete'),
  })
  if (!isConfirmed) return false
  await deleteSession(db, sessionId)
  return true
}
