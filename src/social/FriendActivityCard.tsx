import { Link } from 'react-router'
import { FriendActivityLink } from './FriendsPage'
import { friendsByLatestWorkout } from './social-api'
import { useFriends } from './use-friends'

const HOME_FRIEND_COUNT = 2

/** Home: the latest workout of up to two friends. Hidden until there is any. */
export function FriendActivityCard() {
  const { state } = useFriends()
  if (state.status !== 'ready') return null
  const active = friendsByLatestWorkout(state.friends).filter((friend) => friend.snapshot.recentWorkouts.length > 0)
  if (active.length === 0) return null

  return (
    <section aria-label="Friend activity" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Friend activity</h2>
        <Link to="/friends" className="flex min-h-11 items-center text-sm font-medium text-primary">See all</Link>
      </div>
      <ul className="flex flex-col gap-2">
        {active.slice(0, HOME_FRIEND_COUNT).map((friend) => <li key={friend.id}><FriendActivityLink friend={friend} /></li>)}
      </ul>
    </section>
  )
}
