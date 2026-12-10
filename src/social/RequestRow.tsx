import { confirmBlock } from './confirm-block'
import { acceptFriendRequest, removeFriendship, type Friend } from './social-api'

export const SMALL_BUTTON_CLASS = 'flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium'

/** A pending friend request: accept, decline or block one you got, cancel one you sent. */
export function RequestRow({ friend, onChanged }: { friend: Friend; onChanged: () => void }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2">
      <span className="font-medium">@{friend.username}</span>
      <span className="flex flex-wrap gap-2">
        {friend.isIncoming && (
          <button type="button" onClick={() => void acceptFriendRequest(friend.id).then(onChanged)} className={`${SMALL_BUTTON_CLASS} border-primary text-primary`}>
            Accept
          </button>
        )}
        <button type="button" onClick={() => void removeFriendship(friend.id).then(onChanged)} className={SMALL_BUTTON_CLASS}>
          {friend.isIncoming ? 'Decline' : 'Cancel'}
        </button>
        {friend.isIncoming && (
          <button
            type="button"
            aria-label={`Block @${friend.username}`}
            onClick={() => void confirmBlock(friend).then((isBlocked) => isBlocked && onChanged())}
            className={`${SMALL_BUTTON_CLASS} text-destructive`}
          >
            Block
          </button>
        )}
      </span>
    </li>
  )
}
