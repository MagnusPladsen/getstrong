import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { SwitchRow } from '@/components/SwitchRow'
import { getRestPushSupport } from '@/rest-timer/rest-push'
import { disableFriendPush, enableFriendPush, isFriendPushEnabled } from '@/social/friend-push'
import { useAuth } from '@/sync/use-auth'

const EXPLANATION = 'A notification when someone sends a friend request, accepts yours or high-fives you.'

export default function FriendPushSection() {
  const [support] = useState(getRestPushSupport)
  const [message, setMessage] = useState<string | null>(null)
  const isEnabled = useLiveQuery(isFriendPushEnabled, [])
  const isSignedIn = useAuth().status === 'signedIn'

  if (!isSignedIn) return <p className="text-sm text-muted-foreground">Sign in to get notified about friends.</p>
  if (support === 'needs-install') {
    return <p className="text-sm text-muted-foreground">Install GetStrong to your Home Screen first (see Install app above), then turn this on.</p>
  }
  if (support === 'unsupported') return <p className="text-sm text-muted-foreground">This browser can’t show notifications from web apps.</p>

  async function handleChange(isOn: boolean) {
    setMessage(null)
    try {
      if (!isOn) return await disableFriendPush()
      const isGranted = await enableFriendPush()
      if (!isGranted) setMessage('Notifications are blocked. Allow them for GetStrong in your phone’s settings.')
    } catch {
      setMessage('Couldn’t change friend notifications. Please try again.')
    }
  }

  return (
    <>
      <SwitchRow label="Friend notifications" description={EXPLANATION} isOn={isEnabled === true} onChange={(isOn) => void handleChange(isOn)} />
      {message && <p role="alert">{message}</p>}
    </>
  )
}
