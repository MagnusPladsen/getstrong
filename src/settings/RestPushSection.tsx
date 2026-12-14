import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { SwitchRow } from '@/components/SwitchRow'
import { disableRestPush, enableRestPush, getRestPushSupport, isRestPushEnabled } from '@/rest-timer/rest-push'
import { t } from '@/i18n/translate'

export default function RestPushSection() {
  const [support] = useState(getRestPushSupport)
  const [message, setMessage] = useState<string | null>(null)
  const isEnabled = useLiveQuery(isRestPushEnabled, [])

  if (support === 'needs-install') {
    return <p className="text-sm text-muted-foreground">{t('settings.notifications.needsInstall')}</p>
  }
  if (support === 'unsupported') {
    return <p className="text-sm text-muted-foreground">{t('settings.notifications.unsupported')}</p>
  }

  async function handleEnable() {
    setMessage(null)
    try {
      const isGranted = await enableRestPush()
      if (!isGranted) setMessage(t('settings.notifications.blocked'))
    } catch {
      setMessage(t('settings.restPush.failed'))
    }
  }

  return (
    <>
      <SwitchRow
        label={t('settings.restPush.label')}
        description={t('settings.restPush.description')}
        isOn={isEnabled === true}
        onChange={(isOn) => void (isOn ? handleEnable() : disableRestPush())}
      />
      {message && <p role="alert">{message}</p>}
    </>
  )
}
