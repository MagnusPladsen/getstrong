import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { confirmBlock } from './confirm-block'
import { acceptFriendRequest, removeFriendship, type Friend } from './social-api'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'

export const SMALL_BUTTON_CLASS = 'flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium active:bg-secondary'

/** A pending friend request: accept, decline or block one you got, cancel one you sent. Swiping it left declines or cancels too. */
export function RequestRow({ friend, onChanged }: { friend: Friend; onChanged: () => void }) {
  const removeLabel = friend.isIncoming ? t('social.requests.decline') : t('social.requests.cancel')

  async function handleAccept() {
    await acceptFriendRequest(friend.id)
    showToast(t('social.friends.nowFriends', { username: friend.username }))
    onChanged()
  }

  async function handleRemove() {
    await removeFriendship(friend.id)
    onChanged()
  }

  return (
    <SwipeToDelete as="li" onDelete={handleRemove} label={removeLabel} className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-card px-4 py-2">
        <span className="font-medium">@{friend.username}</span>
        <span className="flex flex-wrap gap-2">
          {friend.isIncoming && (
            <button type="button" onClick={() => void handleAccept()} className={`${SMALL_BUTTON_CLASS} border-primary text-primary`}>
              {t('social.requests.accept')}
            </button>
          )}
          <button type="button" onClick={() => void handleRemove()} className={SMALL_BUTTON_CLASS}>
            {removeLabel}
          </button>
          {friend.isIncoming && (
            <button
              type="button"
              aria-label={t('social.requests.blockLabel', { username: friend.username })}
              onClick={() => void confirmBlock(friend).then((isBlocked) => isBlocked && onChanged())}
              className={`${SMALL_BUTTON_CLASS} text-destructive`}
            >
              {t('social.common.block')}
            </button>
          )}
        </span>
      </div>
    </SwipeToDelete>
  )
}
