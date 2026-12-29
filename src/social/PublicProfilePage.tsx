import { rankForLevel } from '@/xp/levels'
import { Check, Flame, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatTrainingTime, formatWeekStreak } from '@/lib/format-totals'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { PullToRefresh } from '@/gestures/PullToRefresh'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { AchievementBadge } from '@/profile/xp-parts'
import { useAuth } from '@/sync/use-auth'
import { ACHIEVEMENTS } from '@/xp/achievements'
import { getMyProfile, getPublicProfile, sendFriendRequest, type PublicProfile } from './social-api'
import { SharedWorkoutRow } from './SharedWorkoutRow'
import { useFriends } from './use-friends'
import { MilestoneList } from './MilestoneList'
import { intlLocale, t } from '@/i18n/translate'

type LoadState = { status: 'loading' } | { status: 'missing' } | { status: 'failed' } | { status: 'ready'; profile: PublicProfile }

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col rounded-2xl bg-card p-4">
      <span className="font-display text-2xl font-bold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </span>
  )
}

const FRIEND_BUTTON_CLASS = 'flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary px-4 font-semibold text-primary disabled:border-border disabled:text-muted-foreground'

function FriendStateButton({ label, isDone }: { label: string; isDone?: boolean }) {
  return (
    <button type="button" disabled className={FRIEND_BUTTON_CLASS}>
      {isDone ? <Check aria-hidden="true" className="size-5" /> : <UserPlus aria-hidden="true" className="size-5" />}
      {label}
    </button>
  )
}

function AddFriendButton({ username }: { username: string }) {
  const auth = useAuth()
  const { state, reload } = useFriends()
  const [message, setMessage] = useState<string>()
  const [myUsername, setMyUsername] = useState<string | null>()
  const isSignedIn = auth.status === 'signedIn'

  useEffect(() => {
    if (!isSignedIn) return
    getMyProfile().then((profile) => setMyUsername(profile?.username ?? null), () => setMyUsername(null))
  }, [isSignedIn])

  if (auth.status === 'signedOut' || auth.status === 'unavailable') {
    return (
      <div className="flex flex-col gap-1">
        <Link to="/settings" className={FRIEND_BUTTON_CLASS}>
          <UserPlus aria-hidden="true" className="size-5" />
          {t('social.publicProfile.addFriend')}
        </Link>
        <p className="text-sm text-muted-foreground">{t('social.publicProfile.signInToAdd', { username })}</p>
      </div>
    )
  }
  if (state.status !== 'ready' || myUsername === undefined) return <FriendStateButton label={t('social.publicProfile.addFriend')} />
  if (myUsername === username) return <p className="text-sm text-muted-foreground">{t('social.publicProfile.ownProfile')}</p>
  const existing = state.friends.find((friend) => friend.username === username)
  if (existing?.status === 'accepted') return <FriendStateButton label={t('social.publicProfile.alreadyFriends')} isDone />
  if (existing?.status === 'pending' && !existing.isIncoming) return <FriendStateButton label={t('social.publicProfile.requestSent')} isDone />

  async function handleAdd() {
    try {
      const status = await sendFriendRequest(username)
      setMessage(status === 'accepted' ? t('social.publicProfile.nowFriends') : t('social.common.friendRequestSent'))
      void reload()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('social.common.sendFailed'))
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button type="button" onClick={() => void handleAdd()} className={FRIEND_BUTTON_CLASS}>
        <UserPlus aria-hidden="true" className="size-5" />
        {existing?.isIncoming ? t('social.publicProfile.acceptRequest') : t('social.publicProfile.addFriend')}
      </button>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </div>
  )
}

/** Someone's shareable profile: level, streak, totals, achievements and recent workouts. Pull down to reload. */
export default function PublicProfilePage() {
  const { username = '' } = useParams()
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })

  const reload = useCallback(
    () =>
      getPublicProfile(username).then(
        (profile) => setLoad(profile ? { status: 'ready', profile } : { status: 'missing' }),
        () => setLoad((current) => (current.status === 'ready' ? current : { status: 'failed' })),
      ),
    [username],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  if (load.status === 'loading') return null
  if (load.status !== 'ready') {
    return (
      <NotFoundMessage title={load.status === 'missing' ? t('social.publicProfile.notFound') : t('social.publicProfile.loadFailed')} backTo="/" backLabel={t('social.publicProfile.goHome')}>
        <p className="text-muted-foreground">
          {load.status === 'missing' ? t('social.publicProfile.missingBody') : t('social.publicProfile.failedBody')}
        </p>
      </NotFoundMessage>
    )
  }
  const { snapshot } = load.profile
  const achievements = snapshot.latestAchievementIds.flatMap((id) => ACHIEVEMENTS.filter((achievement) => achievement.id === id))

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <PullToRefresh onRefresh={reload} />
      <BackButton fallback="/friends" label={t('social.common.back')} />
      <header className="flex items-center justify-between gap-3">
        <span className="flex flex-col">
          <h1 className="text-2xl font-bold">@{load.profile.username}</h1>
          <span className="text-muted-foreground">{t('social.publicProfile.level', { level: snapshot.level, rank: rankForLevel(snapshot.level).name })}</span>
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <Flame aria-hidden="true" className={cn('size-5', snapshot.weekStreak > 0 ? 'fill-primary text-primary' : 'text-muted-foreground')} />
          {formatWeekStreak(snapshot.weekStreak)}
        </span>
      </header>
      <AddFriendButton username={load.profile.username} />
      <section aria-label={t('social.publicProfile.statsLabel')} className="grid grid-cols-3 gap-2">
        <Stat value={snapshot.workouts.toLocaleString(intlLocale())} label={t('social.publicProfile.workouts')} />
        <Stat value={formatTrainingTime(snapshot.minutes)} label={t('social.publicProfile.trained')} />
        <Stat value={snapshot.records.toLocaleString(intlLocale())} label={t('social.publicProfile.records')} />
      </section>
      <MilestoneList milestones={snapshot.milestones} />
      {achievements.length > 0 && (
        <section aria-label={t('social.publicProfile.achievementsLabel')} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('social.publicProfile.achievementsTitle', { count: snapshot.achievementsEarned })}</h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {achievements.map((achievement) => (
              <li key={achievement.id} className="flex flex-col items-center gap-1 text-center text-xs text-muted-foreground">
                <AchievementBadge state={{ achievement, isEarned: true, value: achievement.target, fraction: 1 }} size="sm" />
                {achievement.name}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-label={t('social.common.recentWorkouts')} className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{t('social.common.recentWorkouts')}</h2>
        {snapshot.recentWorkouts.length === 0 && <p className="text-muted-foreground">{t('social.common.noWorkoutsYet')}</p>}
        <ul className="flex flex-col gap-2">
          {snapshot.recentWorkouts.map((workout) => (
            <SharedWorkoutRow key={workout.startedAt} workout={workout} />
          ))}
        </ul>
      </section>
    </main>
  )
}
