import { confirmAction } from '@/lib/confirm-action'
import { blockFriendship, type Friend } from './social-api'
import { t } from '@/i18n/translate'

/** Asks first, then blocks: ends the request or friendship and stops them asking again. */
export async function confirmBlock(friend: Friend): Promise<boolean> {
  const isConfirmed = await confirmAction({
    title: t('social.block.title', { username: friend.username }),
    message: t('social.block.message'),
    confirmLabel: t('social.common.block'),
    isDestructive: true,
  })
  if (isConfirmed) await blockFriendship(friend.id)
  return isConfirmed
}
