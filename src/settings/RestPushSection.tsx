import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { disableRestPush, enableRestPush, getRestPushSupport, isRestPushEnabled } from '@/rest-timer/rest-push'

interface RestPushSectionProps {
  actionButtonClass: string
}

const EXPLANATION =
  'Get a notification when your rest is over, even with the phone locked. Only an anonymous push address and the end time are sent — never your workout data.'

export default function RestPushSection({ actionButtonClass }: RestPushSectionProps) {
  const [support] = useState(getRestPushSupport)
  const [message, setMessage] = useState<string | null>(null)
  const isEnabled = useLiveQuery(isRestPushEnabled, [])

  if (support === 'needs-install') {
    return <p className="text-sm text-muted-foreground">Install GetStrong to your Home Screen first (see Install app above), then turn this on.</p>
  }
  if (support === 'unsupported') {
    return <p className="text-sm text-muted-foreground">This browser can’t show notifications from web apps.</p>
  }

  async function handleEnable() {
    setMessage(null)
    try {
      const isGranted = await enableRestPush()
      if (!isGranted) setMessage('Notifications are blocked. Allow them for GetStrong in your phone’s settings.')
    } catch {
      setMessage('Couldn’t turn on alerts — please try again.')
    }
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">{EXPLANATION}</p>
      {isEnabled ? (
        <button type="button" className={actionButtonClass} onClick={() => void disableRestPush()}>
          Turn off lock-screen alerts
        </button>
      ) : (
        <button type="button" className={actionButtonClass} onClick={() => void handleEnable()}>
          Turn on lock-screen alerts
        </button>
      )}
      {message && <p role="alert">{message}</p>}
    </>
  )
}
