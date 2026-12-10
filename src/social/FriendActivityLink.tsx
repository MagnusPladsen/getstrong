import { ChevronRight, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatSessionDay } from '@/history/format-session'
import { HighFiveSummary } from './HighFiveSummary'
import { describeMilestone } from './milestones'
import type { Friend } from './social-api'

const MILESTONE_FRESH_MS = 14 * 86_400_000

/** A row linking to a friend's profile with their latest workout and newest milestone. */
export function FriendActivityLink({ friend }: { friend: Friend }) {
  const latest = friend.snapshot?.recentWorkouts[0]
  const [now] = useState(() => Date.now())
  const milestone = friend.snapshot?.milestones.find((item) => now - item.at <= MILESTONE_FRESH_MS)
  return (
    <Link to={`/friends/${friend.username}`} className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-2 hover:bg-secondary">
      <span className="flex flex-1 flex-col">
        <span className="font-medium">@{friend.username}</span>
        <span className="text-sm text-muted-foreground">
          {latest ? `${latest.name} · ${formatSessionDay(latest.startedAt)}` : friend.snapshot ? 'No workouts yet' : 'Profile is private'}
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
  )
}
