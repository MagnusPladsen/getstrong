import { Bell } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { CountBadge } from '@/components/CountBadge'
import { useAuth } from '@/sync/use-auth'
import { syncFriendPush } from './friend-push'
import { formatNotificationCount, useNotificationCount } from './notifications'
import { t } from '@/i18n/translate'

/** Bell linking to Notifications, with a count of what is new. Only for signed-in people. */
export function NotificationBell() {
  const count = useNotificationCount()
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : undefined
  useEffect(() => {
    if (userId) syncFriendPush(userId)
  }, [userId])
  if (!userId) return null
  return (
    <Link
      to="/notifications"
      aria-label={count > 0 ? `${t('social.notifications.title')}, ${formatNotificationCount(count)}` : t('social.notifications.title')}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:bg-secondary"
    >
      <Bell aria-hidden="true" className="size-5" />
      <CountBadge count={count} className="absolute -right-1 -top-1" />
    </Link>
  )
}
