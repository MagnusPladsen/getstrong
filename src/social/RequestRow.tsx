import { confirmBlock } from './confirm-block'
import { acceptFriendRequest, removeFriendship, type Friend } from './social-api'
import { t } from '@/i18n/translate'

export const SMALL_BUTTON_CLASS = 'flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium'

/** A pending friend request: accept, decline or block one you got, cancel one you sent. */
export function RequestRow({ friend, onChanged }: { friend: Friend; onChanged: () => void }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2">
      <span className="font-medium">@{friend.username}</span>
      <span className="flex flex-wrap gap-2">
        {friend.isIncoming && (
          <button type="button" onClick={() => void acceptFriendRequest(friend.id).then(onChanged)} className={`${SMALL_BUTTON_CLASS} border-primary text-primary`}>
            {t('social.requests.accept')}
          </button>
        )}
        <button type="button" onClick={() => void removeFriendship(friend.id).then(onChanged)} className={SMALL_BUTTON_CLASS}>
          {friend.isIncoming ? t('social.requests.decline') : t('social.requests.cancel')}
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
    </li>
  )
}
