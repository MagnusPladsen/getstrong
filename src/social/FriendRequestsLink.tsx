import { ChevronRight, UserPlus } from 'lucide-react'
import { Link } from 'react-router'
import { CountBadge } from '@/components/CountBadge'
import { formatRequestCount } from './incoming-requests'

/** Waiting friend requests, linking to Friends where they can be accepted. */
export function FriendRequestsLink({ count }: { count: number }) {
  return (
    <Link to="/friends" className="flex min-h-14 items-center gap-3 rounded-xl border border-primary bg-card px-4 py-2 hover:bg-secondary">
      <UserPlus aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <span className="flex-1 font-medium">{formatRequestCount(count)}</span>
      <CountBadge count={count} />
      <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
    </Link>
  )
}
