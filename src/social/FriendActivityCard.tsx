import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/sync/use-auth'
import { pickRecentFriendActivity } from './friend-activity'
import { countIncomingRequests } from './incoming-requests'
import { FriendActivityLink } from './FriendActivityLink'
import { FriendRequestsLink } from './FriendRequestsLink'
import { clearCachedFriends, readCachedFriends, writeCachedFriends } from './friends-cache'
import { ReceivedHighFives } from './ReceivedHighFives'
import { useFriends } from './use-friends'
import { WeekRankLink } from './WeekBoard'
import { t } from '@/i18n/translate'

const HOME_FRIEND_COUNT = 2
const LINK_CLASS = 'flex min-h-11 items-center justify-center rounded-xl border border-border px-3 text-sm font-medium'

function QuietFriendsNudge({ hasFriends }: { hasFriends: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <p className="text-sm text-muted-foreground">
        {hasFriends
          ? t('social.activityCard.quietFriends')
          : t('social.activityCard.noFriends')}
      </p>
      <Link to="/friends" className={LINK_CLASS}>{t('social.activityCard.addFriends')}</Link>
    </div>
  )
}

/**
 * Home: waiting friend requests, then the latest workout of up to two friends, or a nudge while they are quiet.
 * It draws at once from the list kept from the last visit and swaps in the fresh one when the network answers,
 * so the card does not arrive late and push the page around.
 */
export function FriendActivityCard() {
  const auth = useAuth()
  const { state } = useFriends()
  const [now] = useState(() => Date.now())
  const userId = auth.status === 'signedIn' ? auth.userId : undefined
  const cached = useMemo(() => (userId ? readCachedFriends(userId) : undefined), [userId])
  const loaded = state.status === 'ready' ? state.friends : undefined
  useEffect(() => {
    if (userId && loaded) writeCachedFriends(userId, loaded)
  }, [userId, loaded])
  const isSignedOut = auth.status === 'signedOut'
  useEffect(() => {
    if (isSignedOut) clearCachedFriends()
  }, [isSignedOut])
  const friends = loaded ?? cached
  if (auth.status !== 'signedIn' || !friends) return null
  const active = pickRecentFriendActivity(friends, now)
  const hasFriends = friends.some((friend) => friend.status === 'accepted')
  const requestCount = countIncomingRequests(friends)

  return (
    <section aria-label={t('social.activityCard.title')} className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('social.activityCard.title')}</h2>
        {active.length > 0 && <Link to="/friends" className="flex min-h-11 items-center text-sm font-medium text-primary">{t('social.activityCard.seeAll')}</Link>}
      </div>
      {requestCount > 0 && <FriendRequestsLink count={requestCount} />}
      <ReceivedHighFives />
      <WeekRankLink friends={friends} />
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
