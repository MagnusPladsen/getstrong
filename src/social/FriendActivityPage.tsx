import { useNavigate, useParams } from 'react-router'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { confirmAction } from '@/lib/confirm-action'
import { describeMilestone, type SharedMilestone } from './milestones'
import { HighFiveButton } from './HighFiveButton'
import { isHighFived, type HighFiveTarget } from './high-fives'
import { MilestoneList } from './MilestoneList'
import { useHighFives } from './use-high-fives'
import { removeFriendship } from './social-api'
import { SharedWorkoutRow } from './SharedWorkoutRow'
import { useFriends } from './use-friends'

/** One friend's recent workouts, with a link to their public profile. */
export default function FriendActivityPage() {
  const { username = '' } = useParams()
  const navigate = useNavigate()
  const { state } = useFriends()
  const highFives = useHighFives()
  if (state.status === 'loading') return null
  const friend = state.status === 'ready' ? state.friends.find((item) => item.username === username && item.status === 'accepted') : undefined
  if (!friend) return <NotFoundMessage title="Friend not found" backTo="/friends" backLabel="Back to friends" />

  async function handleRemove() {
    if (!friend || !(await confirmAction({ title: `Remove @${friend.username}?`, confirmLabel: 'Remove', isDestructive: true }))) return
    await removeFriendship(friend.id)
    void navigate('/friends', { replace: true })
  }

  function renderHighFive(target: HighFiveTarget, label: string) {
    if (!friend || highFives.state.status !== 'ready') return null
    const friendId = friend.id
    return (
      <HighFiveButton
        isGiven={isHighFived(highFives.state.highFives, friendId, target)}
        label={label}
        onToggle={() => highFives.toggle(friendId, target)}
      />
    )
  }

  const renderMilestoneHighFive = (milestone: SharedMilestone) =>
    renderHighFive({ kind: milestone.kind, at: milestone.at }, describeMilestone(milestone).toLowerCase())

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-2xl">
      <BackButton fallback="/friends" label="Friends" />
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">@{friend.username}</h1>
        {friend.snapshot && (
          <Link to={`/u/${friend.username}`} className="flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium">
            View profile
          </Link>
        )}
      </header>
      {!friend.snapshot && <p className="text-muted-foreground">@{friend.username} has made their profile private.</p>}
      {friend.snapshot && <MilestoneList milestones={friend.snapshot.milestones} renderAction={renderMilestoneHighFive} />}
      {friend.snapshot && (
        <section aria-label="Recent workouts" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Recent workouts</h2>
          {friend.snapshot.recentWorkouts.length === 0 && <p className="text-muted-foreground">No workouts yet.</p>}
          <ul className="flex flex-col gap-2">
            {friend.snapshot.recentWorkouts.map((workout) => (
              <SharedWorkoutRow
                key={workout.startedAt}
                workout={workout}
                isShowingExercises
                action={renderHighFive({ kind: 'workout', at: workout.startedAt }, `the ${workout.name} workout`)}
              />
            ))}
          </ul>
        </section>
      )}
      <button type="button" onClick={() => void handleRemove()} className="min-h-11 self-start text-sm font-medium text-destructive">
        Remove friend
      </button>
    </main>
  )
}
