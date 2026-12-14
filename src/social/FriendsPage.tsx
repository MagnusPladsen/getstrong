import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { BlockedList } from './BlockedList'
import { FriendActivityLink } from './FriendActivityLink'
import { RequestRow, SMALL_BUTTON_CLASS } from './RequestRow'
import { friendsByLatestActivity, sendFriendRequest, type Friend } from './social-api'
import { useFriends } from './use-friends'
import { WeekBoard } from './WeekBoard'
import { t } from '@/i18n/translate'
import { TextWithSlot } from './TextWithSlot'

const inputClass = 'min-h-11 flex-1 rounded-xl border border-border bg-card px-3 text-base'

function AddFriendForm({ onAdded }: { onAdded: () => void }) {
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState<string>()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      const status = await sendFriendRequest(username)
      setMessage(status === 'accepted' ? t('social.friends.nowFriends', { username: username.trim().toLowerCase() }) : t('social.common.friendRequestSent'))
      setUsername('')
      onAdded()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('social.common.sendFailed'))
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-2">
      <label htmlFor="friend-username" className="text-sm font-medium">{t('social.friends.addLabel')}</label>
      <span className="flex gap-2">
        <input
          id="friend-username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoCapitalize="none"
          maxLength={20}
          className={inputClass}
        />
        <button type="submit" disabled={username.trim() === ''} className={`${SMALL_BUTTON_CLASS} disabled:opacity-50`}>{t('social.friends.add')}</button>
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
      <BackButton fallback="/" label={t('social.common.back')} />
      <h1 className="text-2xl font-bold">{t('social.friends.title')}</h1>
      {state.status === 'signedOut' && (
        <p className="text-muted-foreground">
          <TextWithSlot
            text={t('social.friends.signedOut')}
            name="link"
            slot={<Link to="/settings" className="font-medium text-primary">{t('social.common.signIn')}</Link>}
          />
        </p>
      )}
      {state.status === 'failed' && <p className="text-muted-foreground">{t('social.friends.loadFailed')}</p>}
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
        <section aria-label={t('social.friends.requestsTitle')} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('social.friends.requestsTitle')}</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((friend) => <RequestRow key={friend.id} friend={friend} onChanged={handleChanged} />)}
          </ul>
        </section>
      )}
      <WeekBoard friends={friends} />
      <AddFriendForm onAdded={onChanged} />
      <section aria-label={t('social.friends.activityLabel')} className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{t('social.friends.activityTitle')}</h2>
        {ordered.length === 0 && (
          <p className="text-muted-foreground">{t('social.friends.empty')}</p>
        )}
        <ul className="flex flex-col gap-2">
          {ordered.map((friend) => <li key={friend.id}><FriendActivityLink friend={friend} /></li>)}
        </ul>
      </section>
      <BlockedList refreshKey={blockedRefresh} />
      <p className="text-sm text-muted-foreground">
        {t('social.friends.privacyNote')} <Link to="/settings" className="font-medium text-primary">{t('social.friends.profileSettings')}</Link>
      </p>
    </>
  )
}
