import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { t } from '@/i18n/translate'
import { confirmRemoveFriend } from './confirm-remove-friend'
import { FriendActivityLink } from './FriendActivityLink'
import type { Friend } from './social-api'

interface FriendRowProps {
  friend: Friend
  /** Runs after the friend has been removed, so the list can reload. */
  onRemoved: () => void
}

/** A friend in the friends list. Swipe it left to remove the friend, after a confirm; the friend's page has a button for the same. */
export function FriendRow({ friend, onRemoved }: FriendRowProps) {
  async function handleRemove(): Promise<boolean> {
    const isRemoved = await confirmRemoveFriend(friend)
    if (isRemoved) onRemoved()
    return isRemoved
  }

  return (
    <SwipeToDelete as="li" onDelete={handleRemove} label={t('social.friendPage.remove')} className="rounded-xl border border-border bg-card">
      <FriendActivityLink friend={friend} className="bg-card pr-2" />
    </SwipeToDelete>
  )
}
