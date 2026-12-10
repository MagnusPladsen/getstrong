import { cn } from '@/lib/utils'

const MAX_SHOWN = 9

interface CountBadgeProps {
  count: number
  className?: string
}

/** A small round alert with a number, e.g. waiting friend requests; hidden at zero. Screen readers get the count from the parent's label. */
export function CountBadge({ count, className }: CountBadgeProps) {
  if (count <= 0) return null
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-bold leading-none text-white',
        className,
      )}
    >
      {count > MAX_SHOWN ? `${MAX_SHOWN}+` : count}
    </span>
  )
}
