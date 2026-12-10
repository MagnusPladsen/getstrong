import { confirmAction } from '@/lib/confirm-action'
import { blockFriendship, type Friend } from './social-api'

/** Asks first, then blocks: ends the request or friendship and stops them asking again. */
export async function confirmBlock(friend: Friend): Promise<boolean> {
  const isConfirmed = await confirmAction({
    title: `Block @${friend.username}?`,
    message: 'They won’t be able to send you requests or high-fives, and won’t be told. You can unblock them in Friends.',
    confirmLabel: 'Block',
    isDestructive: true,
  })
  if (isConfirmed) await blockFriendship(friend.id)
  return isConfirmed
}
