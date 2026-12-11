import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import type { Friend } from './social-api'
import { useMyWeek } from './use-my-week'
import { buildWeekBoard, formatBoardWorkouts } from './week-board'

/** This week's workouts for you and your friends, most first. Hidden until a friend shares their profile. */
export function WeekBoard({ friends }: { friends: Friend[] }) {
  const [now] = useState(() => Date.now())
  const myWeek = useMyWeek()
  if (!myWeek) return null
  const board = buildWeekBoard(myWeek, friends, now)
  if (board.length < 2) return null

  return (
    <section aria-label="This week" className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">This week</h2>
      <ol className="flex flex-col gap-1 rounded-2xl bg-card p-2">
        {board.map((row, index) => (
          <li key={row.isMe ? 'me' : row.username} className={cn('flex min-h-11 items-center gap-3 rounded-xl px-3', row.isMe && 'bg-primary/10')}>
            <span className="w-5 text-sm font-bold text-muted-foreground">{index + 1}</span>
            <span className={cn('flex-1 font-medium', row.isMe && 'text-primary')}>{row.isMe ? 'You' : `@${row.username}`}</span>
            <span className="text-sm text-muted-foreground">
              {formatBoardWorkouts(row)} · {row.minutes} min
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Home: where you stand among friends this week, linking to the full board. */
export function WeekRankLink({ friends }: { friends: Friend[] }) {
  const [now] = useState(() => Date.now())
  const myWeek = useMyWeek()
  if (!myWeek) return null
  const board = buildWeekBoard(myWeek, friends, now)
  if (board.length < 2) return null
  const rank = board.findIndex((row) => row.isMe) + 1
  return (
    <Link to="/friends" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 text-sm hover:bg-secondary">
      <span>
        You’re <span className="font-semibold text-primary">#{rank}</span> of {board.length} this week
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
    </Link>
  )
}
