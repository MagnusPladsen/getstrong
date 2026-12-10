import { describeHighFiveCount, highFiveKey, isHighFived, type HighFiveTarget } from './high-fives'
import { HighFiveButton } from './HighFiveButton'
import { toggleHighFive, useHighFives } from './use-high-fives'

/** The high-five toggle for one friend's workout or milestone, with how many gave one. Hidden until high-fives load. */
export function HighFiveControl({ friendId, target, label }: { friendId: string; target: HighFiveTarget; label: string }) {
  const state = useHighFives()
  if (state.status !== 'ready') return null
  const isGiven = isHighFived(state.highFives, friendId, target)
  const total = state.counts[highFiveKey(friendId, target)] ?? 0
  const isOnlyYou = isGiven && total <= 1
  const caption = isOnlyYou ? '' : describeHighFiveCount(total, isGiven)

  return (
    <span className="flex shrink-0 items-center gap-2">
      {caption && <span className="text-xs text-muted-foreground">{caption}</span>}
      <HighFiveButton isGiven={isGiven} label={label} onToggle={() => toggleHighFive(friendId, target)} />
    </span>
  )
}
