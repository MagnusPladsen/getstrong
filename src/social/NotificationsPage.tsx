import { Bell, Hand } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BackButton } from '@/components/BackButton'
import { formatSessionDay } from '@/history/format-session'
import { useAuth } from '@/sync/use-auth'
import { describeReceivedHighFive } from './high-fives'
import { getNotificationsSeenAt, markNotificationsSeen } from './notifications'
import { RequestRow } from './RequestRow'
import { PullToRefresh } from '@/gestures/PullToRefresh'
import { useFriends, type FriendsState } from './use-friends'
import { refreshHighFives, useHighFives } from './use-high-fives'
import { t } from '@/i18n/translate'
import { SignInPrompt } from './SignInPrompt'

function HighFiveList({ seenBefore }: { seenBefore: number }) {
  const state = useHighFives()
  if (state.status !== 'ready') return null
  const received = state.highFives.filter((item) => !item.isMine).sort((first, second) => second.createdAt - first.createdAt)

  return (
    <section aria-label={t('social.notifications.highFivesTitle')} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{t('social.notifications.highFivesTitle')}</h2>
      {received.length === 0 && <p className="text-muted-foreground">{t('social.notifications.highFivesEmpty')}</p>}
      <ul className="flex flex-col gap-2">
        {received.map((highFive) => (
          <li key={`${highFive.friendId}-${highFive.kind}-${highFive.at}`} className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-2">
            <Hand aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span className="flex-1 font-medium">{describeReceivedHighFive(highFive)}</span>
            {highFive.createdAt > seenBefore && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-foreground">{t('social.notifications.new')}</span>}
            <span className="shrink-0 text-sm text-muted-foreground">{formatSessionDay(highFive.createdAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RequestList({ state, onChanged }: { state: FriendsState; onChanged: () => void }) {
  if (state.status !== 'ready') return null
  const incoming = state.friends.filter((friend) => friend.status === 'pending' && friend.isIncoming)
  if (incoming.length === 0) return null

  return (
    <section aria-label={t('social.notifications.requestsTitle')} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{t('social.notifications.requestsTitle')}</h2>
      <ul className="flex flex-col gap-2">
        {incoming.map((friend) => <RequestRow key={friend.id} friend={friend} onChanged={onChanged} />)}
      </ul>
    </section>
  )
}

/** Friend requests to answer and high-fives from the last 30 days; opening it marks high-fives as seen. Pull down to reload. */
export default function NotificationsPage() {
  const auth = useAuth()
  const { state, reload } = useFriends()
  const userId = auth.status === 'signedIn' ? auth.userId : undefined
  const isSignedIn = userId !== undefined
  const [seenBefore] = useState(() => (userId ? getNotificationsSeenAt(userId) : 0))

  useEffect(() => {
    if (userId) markNotificationsSeen(userId)
  }, [userId])

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/" label={t('social.notifications.home')} />
      <h1 className="text-2xl font-bold">{t('social.notifications.title')}</h1>
      {isSignedIn ? (
        <>
          <PullToRefresh onRefresh={() => Promise.all([reload(), refreshHighFives()])} />
          <RequestList state={state} onChanged={() => void reload()} />
          <HighFiveList seenBefore={seenBefore} />
        </>
      ) : (
        <SignInPrompt icon={Bell} text={t('social.notifications.signedOut')} />
      )}
    </main>
  )
}
