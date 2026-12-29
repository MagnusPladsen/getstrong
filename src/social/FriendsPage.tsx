import { Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { PullToRefresh } from '@/gestures/PullToRefresh'
import { BlockedList } from './BlockedList'
import { FriendActivityLink } from './FriendActivityLink'
import { FriendSearch } from './FriendSearch'
import { RequestRow } from './RequestRow'
import { friendsByLatestActivity, type Friend } from './social-api'
import { useFriends } from './use-friends'
import { WeekBoard } from './WeekBoard'
import { t } from '@/i18n/translate'
import { SignInPrompt } from './SignInPrompt'

/** Friend activity, requests and adding friends. */
export default function FriendsPage() {
  const { state, reload } = useFriends()

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/" label={t('social.common.back')} />
      <h1 className="text-2xl font-bold">{t('social.friends.title')}</h1>
      {state.status === 'signedOut' && <SignInPrompt icon={Users} text={t('social.friends.signedOut')} />}
      {state.status === 'failed' && <p className="text-muted-foreground">{t('social.friends.loadFailed')}</p>}
      {state.status !== 'signedOut' && <PullToRefresh onRefresh={reload} />}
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
      <FriendSearch friends={friends} onChanged={onChanged} />
      {requests.length > 0 && (
        <section aria-label={t('social.friends.requestsTitle')} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('social.friends.requestsTitle')}</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((friend) => <RequestRow key={friend.id} friend={friend} onChanged={handleChanged} />)}
          </ul>
        </section>
      )}
      <WeekBoard friends={friends} />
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
