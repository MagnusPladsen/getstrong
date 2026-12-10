import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { formatSessionDay } from '@/history/format-session'
import type { Friend } from './social-api'

/** A row linking to a friend's profile with their latest workout. */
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
