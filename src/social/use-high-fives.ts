import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/sync/use-auth'
import { highFiveKey, isHighFived, type HighFive, type HighFiveTarget } from './high-fives'
import { listHighFiveCounts, listHighFives, setHighFive } from './social-api'

export type HighFivesState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; highFives: HighFive[]; counts: Record<string, number> }

const REFRESH_INTERVAL_MS = 30_000
const SIGNED_OUT: HighFivesState = { status: 'unavailable' }

let state: HighFivesState = { status: 'loading' }
let lastRefreshAt = Number.NEGATIVE_INFINITY
/** Whose high-fives the store holds, so another account on this device never sees them. */
let ownerId: string | undefined
const listeners = new Set<() => void>()

function setState(next: HighFivesState): void {
  state = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function refresh(userId: string): Promise<void> {
  lastRefreshAt = Date.now()
  return Promise.all([listHighFives(), listHighFiveCounts()]).then(
    ([highFives, counts]) => {
      if (ownerId === userId) setState({ status: 'ready', highFives, counts })
    },
    () => {
      if (ownerId === userId) setState({ status: 'unavailable' })
    },
  )
}

function refreshIfStale(userId: string): void {
  if (ownerId !== userId) {
    ownerId = userId
    lastRefreshAt = Number.NEGATIVE_INFINITY
    setState({ status: 'loading' })
  }
  if (Date.now() - lastRefreshAt >= REFRESH_INTERVAL_MS) void refresh(userId)
}

/** Loads high-fives again right now, for a pull to refresh. Settles once they are in; does nothing while signed out. */
export function refreshHighFives(): Promise<void> {
  return ownerId ? refresh(ownerId) : Promise.resolve()
}

function withToggled(current: Extract<HighFivesState, { status: 'ready' }>, friendId: string, target: HighFiveTarget, isGiving: boolean) {
  const key = highFiveKey(friendId, target)
  const others = current.highFives.filter((item) => !(item.isMine && highFiveKey(item.friendId, item) === key))
  const highFives = isGiving ? [{ ...target, friendId, isMine: true, username: '', createdAt: Date.now() }, ...others] : others
  const total = Math.max(0, (current.counts[key] ?? 0) + (isGiving ? 1 : -1))
  return { status: 'ready' as const, highFives, counts: { ...current.counts, [key]: total } }
}

/** Gives or takes back a high-five at once, rolling back if the server refuses. */
export function toggleHighFive(friendId: string, target: HighFiveTarget): void {
  if (state.status !== 'ready') return
  const isGiving = !isHighFived(state.highFives, friendId, target)
  setState(withToggled(state, friendId, target, isGiving))
  setHighFive(friendId, target, isGiving).catch(() => {
    if (state.status === 'ready') setState(withToggled(state, friendId, target, !isGiving))
  })
}

/** High-fives you gave and got, plus totals on friends' items; shared by every screen, refreshed on open and on return. */
export function useHighFives(): HighFivesState {
  const auth = useAuth()
  const userId = auth.status === 'signedIn' ? auth.userId : undefined
  const current = useSyncExternalStore(subscribe, () => state)

  useEffect(() => {
    if (!userId) return
    refreshIfStale(userId)
    const handleVisible = () => document.visibilityState === 'visible' && refreshIfStale(userId)
    document.addEventListener('visibilitychange', handleVisible)
    return () => document.removeEventListener('visibilitychange', handleVisible)
  }, [userId])

  return userId && userId === ownerId ? current : SIGNED_OUT
}
