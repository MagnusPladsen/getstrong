import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { BlockedList } from './BlockedList'
import { FriendActivityLink } from './FriendActivityLink'
import { RequestRow, SMALL_BUTTON_CLASS } from './RequestRow'
import { friendsByLatestActivity, sendFriendRequest, type Friend } from './social-api'
import { useFriends } from './use-friends'
import { WeekBoard } from './WeekBoard'

const inputClass = 'min-h-11 flex-1 rounded-xl border border-border bg-card px-3 text-base'

function AddFriendForm({ onAdded }: { onAdded: () => void }) {
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState<string>()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      const status = await sendFriendRequest(username)
      setMessage(status === 'accepted' ? `You and @${username.trim().toLowerCase()} are now friends.` : 'Friend request sent.')
      setUsername('')
      onAdded()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Couldn’t send the request.')
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-2">
      <label htmlFor="friend-username" className="text-sm font-medium">Add a friend by username</label>
      <span className="flex gap-2">
        <input
          id="friend-username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoCapitalize="none"
          maxLength={20}
          className={inputClass}
        />
        <button type="submit" disabled={username.trim() === ''} className={`${SMALL_BUTTON_CLASS} disabled:opacity-50`}>Add</button>
      </span>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </form>
  )
}

/** Friend activity, requests and adding friends. */
export default function FriendsPage() {
  const { state, reload } = useFriends()

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/" label="Back" />
      <h1 className="text-2xl font-bold">Friends</h1>
      {state.status === 'signedOut' && (
        <p className="text-muted-foreground">
          <Link to="/settings" className="font-medium text-primary">Sign in</Link> to add friends and see what they train.
        </p>
      )}
      {state.status === 'failed' && <p className="text-muted-foreground">Couldn’t load friends. Check your connection.</p>}
      {state.status === 'ready' && <FriendsContent friends={state.friends} onChanged={reload} />}
    </main>
  )
}

function FriendsContent({ friends, onChanged }: { friends: Friend[]; onChanged: () => void }) {
  const [blockedRefresh, setBlockedRefresh] = useState(0)
  const handleChanged = () => {
    setBlockedRefresh((count) => count + 1)
    onChanged()
  }
  const requests = friends.filter((friend) => friend.status === 'pending')
  const accepted = friends.filter((friend) => friend.status === 'accepted')
  const active = friendsByLatestActivity(friends)
  const ordered = [...active, ...accepted.filter((friend) => !active.includes(friend as (typeof active)[number]))]

  return (
    <>
      {requests.length > 0 && (
        <section aria-label="Requests" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Requests</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((friend) => <RequestRow key={friend.id} friend={friend} onChanged={handleChanged} />)}
          </ul>
        </section>
      )}
      <WeekBoard friends={friends} />
      <AddFriendForm onAdded={onChanged} />
      <section aria-label="Friend activity" className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Activity</h2>
        {ordered.length === 0 && (
          <p className="text-muted-foreground">No friends yet. Add someone by username, or share your profile link from Profile.</p>
        )}
        <ul className="flex flex-col gap-2">
          {ordered.map((friend) => <li key={friend.id}><FriendActivityLink friend={friend} /></li>)}
        </ul>
      </section>
      <BlockedList refreshKey={blockedRefresh} />
      <p className="text-sm text-muted-foreground">
        Friends see your profile only while it’s public. <Link to="/settings" className="font-medium text-primary">Profile settings</Link>
      </p>
    </>
  )
}
