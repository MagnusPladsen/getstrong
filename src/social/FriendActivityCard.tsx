import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/sync/use-auth'
import { pickRecentFriendActivity } from './friend-activity'
import { countIncomingRequests } from './incoming-requests'
import { FriendActivityLink } from './FriendActivityLink'
import { FriendRequestsLink } from './FriendRequestsLink'
import { ReceivedHighFives } from './ReceivedHighFives'
import { useFriends } from './use-friends'
import { WeekRankLink } from './WeekBoard'

const HOME_FRIEND_COUNT = 2
const LINK_CLASS = 'flex min-h-11 items-center justify-center rounded-xl border border-border px-3 text-sm font-medium'

function QuietFriendsNudge({ hasFriends }: { hasFriends: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <p className="text-sm text-muted-foreground">
        {hasFriends
          ? 'None of your friends have trained in the last two weeks. Be the first to train, or add more friends.'
          : 'Add friends to see what they train.'}
      </p>
      <Link to="/friends" className={LINK_CLASS}>Add friends</Link>
    </div>
  )
}

/** Home: waiting friend requests, then the latest workout of up to two friends, or a nudge while they are quiet. */
export function FriendActivityCard() {
  const auth = useAuth()
  const { state } = useFriends()
  const [now] = useState(() => Date.now())
  if (auth.status !== 'signedIn' || state.status !== 'ready') return null
  const active = pickRecentFriendActivity(state.friends, now)
  const hasFriends = state.friends.some((friend) => friend.status === 'accepted')
  const requestCount = countIncomingRequests(state.friends)

  return (
    <section aria-label="Friend activity" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Friend activity</h2>
        {active.length > 0 && <Link to="/friends" className="flex min-h-11 items-center text-sm font-medium text-primary">See all</Link>}
      </div>
      {requestCount > 0 && <FriendRequestsLink count={requestCount} />}
      <ReceivedHighFives />
      <WeekRankLink friends={state.friends} />
      {active.length === 0 ? (
        <QuietFriendsNudge hasFriends={hasFriends} />
      ) : (
        <ul className="flex flex-col gap-2">
          {active.slice(0, HOME_FRIEND_COUNT).map((friend) => <li key={friend.id}><FriendActivityLink friend={friend} /></li>)}
        </ul>
      )}
    </section>
  )
}
