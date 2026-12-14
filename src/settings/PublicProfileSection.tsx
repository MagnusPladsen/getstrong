import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { SwitchRow } from '@/components/SwitchRow'
import { db } from '@/db/db'
import { getMyProfile, publicProfileUrl, saveMyProfile, type MyProfile } from '@/social/social-api'
import { useAuth } from '@/sync/use-auth'
import { t } from '@/i18n/translate'

const buttonClass = 'flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-medium disabled:opacity-50'
const inputClass = 'min-h-11 rounded-xl border border-border bg-card px-3 text-base font-normal'

type LoadState = { status: 'loading' } | { status: 'ready'; saved: MyProfile | null } | { status: 'failed' }

/** Username and on/off switch for the shareable profile. Only shown when signed in. */
export function PublicProfileSection() {
  const auth = useAuth()
  const isSignedIn = auth.status === 'signedIn'
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState<string>()
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (!isSignedIn) return
    getMyProfile().then(
      (saved) => {
        setLoad({ status: 'ready', saved })
        setUsername(saved?.username ?? '')
      },
      () => setLoad({ status: 'failed' }),
    )
  }, [isSignedIn])

  if (!isSignedIn) return <p className="text-sm text-muted-foreground">{t('settings.publicProfile.signInFirst')}</p>
  if (load.status === 'loading') return null
  if (load.status === 'failed') return <p className="text-sm text-muted-foreground">{t('settings.publicProfile.loadFailed')}</p>
  const saved = load.saved

  async function save(next: MyProfile) {
    setIsBusy(true)
    setMessage(undefined)
    try {
      await saveMyProfile(db, next)
      setLoad({ status: 'ready', saved: { ...next, username: next.username.trim().toLowerCase() } })
      setMessage(t('settings.publicProfile.saved'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('settings.publicProfile.saveFailed'))
    } finally {
      setIsBusy(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void save({ username, isPublic: saved?.isPublic ?? true })
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {t('settings.publicProfile.intro')}
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t('settings.publicProfile.username')}
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoCapitalize="none"
            autoComplete="username"
            maxLength={20}
            aria-describedby="username-help"
            className={inputClass}
          />
        </label>
        <p id="username-help" className="-mt-2 text-xs text-muted-foreground">{t('settings.publicProfile.usernameHelp')}</p>
        <button type="submit" disabled={isBusy || username.trim() === (saved?.username ?? '')} className={buttonClass}>
          {saved ? t('settings.publicProfile.saveUsername') : t('settings.publicProfile.create')}
        </button>
      </form>
      {saved && (
        <>
          <SwitchRow
            label={t('settings.publicProfile.switchLabel')}
            description={t('settings.publicProfile.switchDescription')}
            isOn={saved.isPublic}
            isDisabled={isBusy}
            onChange={(isOn) => void save({ username: saved.username, isPublic: isOn })}
          />
          {saved.isPublic && (
            <Link to={`/u/${saved.username}`} className="text-sm font-medium text-primary">
              {publicProfileUrl(saved.username).replace(/^https?:\/\//, '')}
            </Link>
          )}
        </>
      )}
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </div>
  )
}
