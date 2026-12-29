import { useNavigate, useParams } from 'react-router'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { PullToRefresh } from '@/gestures/PullToRefresh'
import { confirmAction } from '@/lib/confirm-action'
import { showToast } from '@/lib/toast'
import { describeMilestone, type SharedMilestone } from './milestones'
import { HighFiveControl } from './HighFiveControl'
import { MilestoneList } from './MilestoneList'
import { confirmBlock } from './confirm-block'
import { removeFriendship } from './social-api'
import { SharedWorkoutRow } from './SharedWorkoutRow'
import { useFriends } from './use-friends'
import { t } from '@/i18n/translate'

/** One friend's recent workouts, with a link to their public profile. Pull down to reload. */
export default function FriendActivityPage() {
  const { username = '' } = useParams()
  const navigate = useNavigate()
  const { state, reload } = useFriends()
  if (state.status === 'loading') return null
  const friend = state.status === 'ready' ? state.friends.find((item) => item.username === username && item.status === 'accepted') : undefined
  if (!friend) return <NotFoundMessage title={t('social.friendPage.notFound')} backTo="/friends" backLabel={t('social.friendPage.backToFriends')} />

  async function handleRemove() {
    if (!friend || !(await confirmAction({ title: t('social.friendPage.removeTitle', { username: friend.username }), confirmLabel: t('social.friendPage.remove'), isDestructive: true }))) return
    await removeFriendship(friend.id)
    showToast(t('social.friendPage.removed', { username: friend.username }))
    void navigate('/friends', { replace: true })
  }

  async function handleBlock() {
    if (friend && (await confirmBlock(friend))) void navigate('/friends', { replace: true })
  }

  const friendId = friend.id
  const renderMilestoneHighFive = (milestone: SharedMilestone) => (
    <HighFiveControl friendId={friendId} target={{ kind: milestone.kind, at: milestone.at }} label={describeMilestone(milestone).toLowerCase()} />
  )

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <PullToRefresh onRefresh={reload} />
      <BackButton fallback="/friends" label={t('social.friends.title')} />
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">@{friend.username}</h1>
        {friend.snapshot && (
          <Link to={`/u/${friend.username}`} className="flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium">
            {t('social.friendPage.viewProfile')}
          </Link>
        )}
      </header>
      {!friend.snapshot && <p className="text-muted-foreground">{t('social.friendPage.privateProfile', { username: friend.username })}</p>}
      {friend.snapshot && <MilestoneList milestones={friend.snapshot.milestones} renderAction={renderMilestoneHighFive} />}
      {friend.snapshot && (
        <section aria-label={t('social.common.recentWorkouts')} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('social.common.recentWorkouts')}</h2>
          {friend.snapshot.recentWorkouts.length === 0 && <p className="text-muted-foreground">{t('social.common.noWorkoutsYet')}</p>}
          <ul className="flex flex-col gap-2">
            {friend.snapshot.recentWorkouts.map((workout) => (
              <SharedWorkoutRow
                key={workout.startedAt}
                workout={workout}
                isShowingExercises
                action={<HighFiveControl friendId={friendId} target={{ kind: 'workout', at: workout.startedAt }} label={t('social.highFive.workoutLabel', { name: workout.name })} />}
              />
            ))}
          </ul>
        </section>
      )}
      <div className="flex gap-4">
        <button type="button" onClick={() => void handleRemove()} className="min-h-11 text-sm font-medium text-destructive">
          {t('social.friendPage.removeFriend')}
        </button>
        <button type="button" onClick={() => void handleBlock()} className="min-h-11 text-sm font-medium text-destructive">
          {t('social.common.block')}
        </button>
      </div>
    </main>
  )
}
