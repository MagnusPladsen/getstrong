import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { SwitchRow } from '@/components/SwitchRow'
import { disableRestPush, enableRestPush, getRestPushSupport, isRestPushEnabled } from '@/rest-timer/rest-push'

const EXPLANATION = 'Buzz when rest ends, even with the phone locked. Only the end time is sent, never your workouts.'

export default function RestPushSection() {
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
      <SwitchRow
        label="Lock-screen alerts"
        description={EXPLANATION}
        isOn={isEnabled === true}
        onChange={(isOn) => void (isOn ? handleEnable() : disableRestPush())}
      />
      {message && <p role="alert">{message}</p>}
    </>
  )
}
