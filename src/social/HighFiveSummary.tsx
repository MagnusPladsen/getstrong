import { Hand } from 'lucide-react'
import { cn } from '@/lib/utils'
import { describeHighFiveCount, highFiveKey, isHighFived, type HighFiveTarget } from './high-fives'
import { useHighFives } from './use-high-fives'

/** A read-only "You and 2 others" line for a friend's workout or milestone. Renders nothing without high-fives. */
export function HighFiveSummary({ friendId, target }: { friendId: string; target: HighFiveTarget }) {
  const state = useHighFives()
  if (state.status !== 'ready') return null
  const isGiven = isHighFived(state.highFives, friendId, target)
  const caption = describeHighFiveCount(state.counts[highFiveKey(friendId, target)] ?? 0, isGiven)
  if (!caption) return null

  return (
    <span className={cn('flex items-center gap-1 text-xs', isGiven ? 'text-primary' : 'text-muted-foreground')}>
      <Hand aria-hidden="true" className="size-3.5 shrink-0" />
      {caption}
    </span>
  )
}
