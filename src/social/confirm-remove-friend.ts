import { confirmAction } from '@/lib/confirm-action'
import { showToast } from '@/lib/toast'
import { t } from '@/i18n/translate'
import { removeFriendship, type Friend } from './social-api'

/** Asks first, then ends the friendship and says so in a toast. Resolves `false` when the question was cancelled. */
export async function confirmRemoveFriend(friend: Pick<Friend, 'id' | 'username'>): Promise<boolean> {
  const isConfirmed = await confirmAction({
    title: t('social.friendPage.removeTitle', { username: friend.username }),
    confirmLabel: t('social.friendPage.remove'),
    isDestructive: true,
  })
  if (!isConfirmed) return false
  await removeFriendship(friend.id)
  showToast(t('social.friendPage.removed', { username: friend.username }))
  return true
}
