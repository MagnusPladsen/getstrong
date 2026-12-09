import { ChevronRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { formatSessionDay } from '@/history/format-session'
import { acceptFriendRequest, friendsByLatestWorkout, removeFriendship, sendFriendRequest, type Friend } from './social-api'
import { useFriends } from './use-friends'

const inputClass = 'min-h-11 flex-1 rounded-xl border border-border bg-card px-3 text-base'
const smallButtonClass = 'flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium'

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
        <button type="submit" disabled={username.trim() === ''} className={`${smallButtonClass} disabled:opacity-50`}>Add</button>
      </span>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </form>
  )
}

function RequestRow({ friend, onChanged }: { friend: Friend; onChanged: () => void }) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2">
      <span className="font-medium">@{friend.username}</span>
      <span className="flex gap-2">
        {friend.isIncoming && (
          <button type="button" onClick={() => void acceptFriendRequest(friend.id).then(onChanged)} className={`${smallButtonClass} border-primary text-primary`}>
            Accept
          </button>
        )}
        <button type="button" onClick={() => void removeFriendship(friend.id).then(onChanged)} className={smallButtonClass}>
          {friend.isIncoming ? 'Decline' : 'Cancel'}
        </button>
      </span>
    </li>
  )
}

export function FriendActivityLink({ friend }: { friend: Friend }) {
  const latest = friend.snapshot?.recentWorkouts[0]
  return (
    <Link to={`/friends/${friend.username}`} className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-2 hover:bg-secondary">
      <span className="flex flex-1 flex-col">
        <span className="font-medium">@{friend.username}</span>
        <span className="text-sm text-muted-foreground">
          {latest ? `${latest.name} · ${formatSessionDay(latest.startedAt)}` : friend.snapshot ? 'No workouts yet' : 'Profile is private'}
        </span>
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
    </Link>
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
  const requests = friends.filter((friend) => friend.status === 'pending')
  const accepted = friends.filter((friend) => friend.status === 'accepted')
  const active = friendsByLatestWorkout(friends)
  const ordered = [...active, ...accepted.filter((friend) => !active.includes(friend as (typeof active)[number]))]

  return (
    <>
      <AddFriendForm onAdded={onChanged} />
      {requests.length > 0 && (
        <section aria-label="Requests" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Requests</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((friend) => <RequestRow key={friend.id} friend={friend} onChanged={onChanged} />)}
          </ul>
        </section>
      )}
      <section aria-label="Friend activity" className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Activity</h2>
        {ordered.length === 0 && (
          <p className="text-muted-foreground">No friends yet. Add someone by username, or share your profile link from Profile.</p>
        )}
        <ul className="flex flex-col gap-2">
          {ordered.map((friend) => <li key={friend.id}><FriendActivityLink friend={friend} /></li>)}
        </ul>
      </section>
      <p className="text-sm text-muted-foreground">
        Friends see your profile only while it’s public. <Link to="/settings" className="font-medium text-primary">Profile settings</Link>
      </p>
    </>
  )
}
