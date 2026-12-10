import { liveQuery } from 'dexie'
import { db } from '@/db/db'
import { getSetting, setSetting } from '@/settings/settings-repo'
import type { RestTimerState } from './rest-timer'

const PUSH_SERVICE_URL = 'https://push.pladsen.dev/rest'
const VAPID_PUBLIC_KEY = 'BPqcK_YRxJXOkxyyBBq9wGRiu4FyPRn4NeiaJDc04I0fk383Y4NaLYV7YL4rgvkoSPodLrJBNKTqF8au0bhfvys'
const ENABLED_KEY = 'restPushEnabled'
const EARLY_CANCEL_MARGIN_MS = 1000

export type RestPushSupport = 'supported' | 'needs-install' | 'unsupported'

export type PushAction = { type: 'schedule'; endsAt: number } | { type: 'cancel' } | { type: 'none' }

export function getRestPushSupport(): RestPushSupport {
  const hasWorkerPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  if (hasWorkerPush) return 'supported'
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'needs-install' : 'unsupported'
}

export function decidePushAction(scheduledEndsAt: number | null, rest: RestTimerState | null, now: number): PushAction {
  if (rest && rest.endsAt > now) return rest.endsAt === scheduledEndsAt ? { type: 'none' } : { type: 'schedule', endsAt: rest.endsAt }
  const wasSkippedEarly = scheduledEndsAt !== null && scheduledEndsAt > now + EARLY_CANCEL_MARGIN_MS
  return wasSkippedEarly ? { type: 'cancel' } : { type: 'none' }
}

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

/** This device's push subscription, shared by rest alerts and friend notifications. */
export async function getPushSubscription(): Promise<PushSubscription> {
  const registration = await navigator.serviceWorker.ready
  const existing = await registration.pushManager.getSubscription()
  if (existing) return existing
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeBase64Url(VAPID_PUBLIC_KEY) })
}

export async function enableRestPush(): Promise<boolean> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  await getPushSubscription()
  await setSetting(db, ENABLED_KEY, true)
  return true
}

export function disableRestPush(): Promise<void> {
  return setSetting(db, ENABLED_KEY, false)
}

export function isRestPushEnabled(): Promise<boolean> {
  return getSetting<boolean>(db, ENABLED_KEY, false)
}

async function sendPushRequest(action: PushAction): Promise<void> {
  if (action.type === 'none') return
  const { endpoint } = await getPushSubscription()
  const body = action.type === 'schedule' ? { endpoint, endsAt: action.endsAt } : { endpoint }
  const response = await fetch(PUSH_SERVICE_URL, {
    method: action.type === 'schedule' ? 'PUT' : 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`Push service responded ${response.status}`)
}

export function watchRestPush(): void {
  if (getRestPushSupport() !== 'supported') return
  let scheduledEndsAt: number | null = null
  const watched = liveQuery(async () => ({
    isEnabled: await isRestPushEnabled(),
    rest: await getSetting<RestTimerState | null>(db, 'activeRest', null),
  }))
  watched.subscribe({
    next: ({ isEnabled, rest }) => {
      if (!isEnabled || Notification.permission !== 'granted') return
      const action = decidePushAction(scheduledEndsAt, rest, Date.now())
      if (action.type === 'none') return
      scheduledEndsAt = action.type === 'schedule' ? action.endsAt : null
      sendPushRequest(action).catch((error: unknown) => console.warn('Rest push request failed', error))
    },
    error: (error: unknown) => console.warn('Rest push watch failed', error),
  })
}
