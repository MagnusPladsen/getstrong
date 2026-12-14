import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { SwitchRow } from '@/components/SwitchRow'
import { getRestPushSupport } from '@/rest-timer/rest-push'
import { disableFriendPush, enableFriendPush, isFriendPushEnabled } from '@/social/friend-push'
import { useAuth } from '@/sync/use-auth'
import { t } from '@/i18n/translate'

export default function FriendPushSection() {
  const [support] = useState(getRestPushSupport)
  const [message, setMessage] = useState<string | null>(null)
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : undefined
  const isEnabled = useLiveQuery(() => (userId ? isFriendPushEnabled(userId) : false), [userId])

  if (!userId) return <p className="text-sm text-muted-foreground">{t('settings.friendPush.signInFirst')}</p>
  if (support === 'needs-install') {
    return <p className="text-sm text-muted-foreground">{t('settings.notifications.needsInstall')}</p>
  }
  if (support === 'unsupported') return <p className="text-sm text-muted-foreground">{t('settings.notifications.unsupported')}</p>

  async function handleChange(signedInId: string, isOn: boolean) {
    setMessage(null)
    try {
      if (!isOn) {
        await disableFriendPush(signedInId)
        return
      }
      const isGranted = await enableFriendPush(signedInId)
      if (!isGranted) setMessage(t('settings.notifications.blocked'))
    } catch {
      setMessage(t('settings.friendPush.failed'))
    }
  }

  return (
    <>
      <SwitchRow label={t('settings.friendPush.label')} description={t('settings.friendPush.description')} isOn={isEnabled === true} onChange={(isOn) => void handleChange(userId, isOn)} />
      {message && <p role="alert">{message}</p>}
    </>
  )
}
