import { db } from '@/db/db'
import { getPushSubscription, getRestPushSupport } from '@/rest-timer/rest-push'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { removePushSubscription, savePushSubscription } from './social-api'

const ENABLED_KEY = 'friendPushEnabled'
const syncedUsers = new Set<string>()

export function isFriendPushEnabled(): Promise<boolean> {
  return getSetting<boolean>(db, ENABLED_KEY, false)
}

async function saveThisDevice(): Promise<void> {
  const { endpoint, keys } = (await getPushSubscription()).toJSON()
  if (!endpoint || !keys?.p256dh || !keys.auth) throw new Error('This browser gave no push keys.')
  await savePushSubscription(endpoint, keys.p256dh, keys.auth)
}

/** Asks for permission and registers this device for friend requests and high-fives. False when blocked. */
export async function enableFriendPush(): Promise<boolean> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  await saveThisDevice()
  await setSetting(db, ENABLED_KEY, true)
  return true
}

/** Stops friend notifications on this device; rest alerts keep working. */
export async function disableFriendPush(): Promise<void> {
  await setSetting(db, ENABLED_KEY, false)
  await stopFriendPushOnThisDevice()
}

/** Unregisters this device on the server, for turning off or signing out. */
export async function stopFriendPushOnThisDevice(): Promise<void> {
  if (getRestPushSupport() !== 'supported') return
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()
  if (subscription) await removePushSubscription(subscription.endpoint)
}

/** Re-registers this device once per account per app start, so a renewed subscription keeps working. */
export function syncFriendPush(userId: string): void {
  if (syncedUsers.has(userId) || getRestPushSupport() !== 'supported') return
  syncedUsers.add(userId)
  void (async () => {
    if (!(await isFriendPushEnabled()) || Notification.permission !== 'granted') return
    await saveThisDevice()
  })().catch(() => syncedUsers.delete(userId))
}
