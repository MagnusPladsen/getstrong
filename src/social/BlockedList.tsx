import { useEffect, useState } from 'react'
import { SMALL_BUTTON_CLASS } from './RequestRow'
import { listBlocked, unblockUser } from './social-api'

/** People you blocked, with a way to unblock. Hidden when there are none. */
export function BlockedList({ refreshKey }: { refreshKey: number }) {
  const [blocked, setBlocked] = useState<string[]>([])

  useEffect(() => {
    let isCurrent = true
    listBlocked().then((usernames) => isCurrent && setBlocked(usernames), () => undefined)
    return () => {
      isCurrent = false
    }
  }, [refreshKey])

  if (blocked.length === 0) return null

  async function handleUnblock(username: string) {
    await unblockUser(username)
    setBlocked((current) => current.filter((item) => item !== username))
  }

  return (
    <section aria-label="Blocked" className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Blocked</h2>
      <ul className="flex flex-col gap-2">
        {blocked.map((username) => (
          <li key={username} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2">
            <span className="font-medium">@{username}</span>
            <button type="button" aria-label={`Unblock @${username}`} onClick={() => void handleUnblock(username)} className={SMALL_BUTTON_CLASS}>
              Unblock
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
