import { ChevronRight, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatSessionDay } from '@/history/format-session'
import { isHighFived } from './high-fives'
import { HighFiveButton } from './HighFiveButton'
import { HighFiveSummary } from './HighFiveSummary'
import { describeMilestone } from './milestones'
import type { Friend } from './social-api'
import { toggleHighFive, useHighFives } from './use-high-fives'
import { t } from '@/i18n/translate'

const MILESTONE_FRESH_MS = 14 * 86_400_000

function LatestWorkoutHighFive({ friend, workout }: { friend: Friend; workout: { name: string; startedAt: number } }) {
  const state = useHighFives()
  if (state.status !== 'ready') return null
  const target = { kind: 'workout' as const, at: workout.startedAt }
  return (
    <HighFiveButton
      isCompact
      isGiven={isHighFived(state.highFives, friend.id, target)}
      label={t('social.activityLink.latestWorkout', { username: friend.username })}
      onToggle={() => toggleHighFive(friend.id, target)}
    />
  )
}

/** A row linking to a friend's profile with their latest workout and newest milestone, plus a high-five for that workout. */
export function FriendActivityLink({ friend }: { friend: Friend }) {
  const latest = friend.snapshot?.recentWorkouts[0]
  const [now] = useState(() => Date.now())
  const milestone = friend.snapshot?.milestones.find((item) => now - item.at <= MILESTONE_FRESH_MS)
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card pr-2">
      <Link to={`/friends/${friend.username}`} className="flex min-h-14 flex-1 items-center gap-3 rounded-xl px-4 py-2 hover:bg-secondary">
        <span className="flex flex-1 flex-col">
          <span className="font-medium">@{friend.username}</span>
          <span className="text-sm text-muted-foreground">
            {latest ? `${latest.name} · ${formatSessionDay(latest.startedAt)}` : friend.snapshot ? t('social.activityLink.noWorkouts') : t('social.activityLink.privateProfile')}
          </span>
          {latest && <HighFiveSummary friendId={friend.id} target={{ kind: 'workout', at: latest.startedAt }} />}
          {milestone && (
            <span className="flex items-center gap-1 text-sm font-medium text-primary">
              <Trophy aria-hidden="true" className="size-4 shrink-0" />
              {describeMilestone(milestone)} · {formatSessionDay(milestone.at)}
            </span>
          )}
          {milestone && <HighFiveSummary friendId={friend.id} target={{ kind: milestone.kind, at: milestone.at }} />}
        </span>
        <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
      </Link>
      {latest && <LatestWorkoutHighFive friend={friend} workout={latest} />}
    </div>
  )
}
