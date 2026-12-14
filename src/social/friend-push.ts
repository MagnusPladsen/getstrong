import { db } from '@/db/db'
import { getPushSubscription, getRestPushSupport } from '@/rest-timer/rest-push'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { removePushSubscription, savePushSubscription } from './social-api'
import { getLocale } from '@/i18n/locale-store'
import { t } from '@/i18n/translate'

/** Per account, so someone else signing in on this device is never enrolled without asking. */
const ENABLED_KEY_PREFIX = 'friendPushEnabled.'
const SIGN_OUT_TIMEOUT_MS = 4000
const syncedUsers = new Set<string>()

export function isFriendPushEnabled(userId: string): Promise<boolean> {
  return getSetting<boolean>(db, ENABLED_KEY_PREFIX + userId, false)
}

/** The existing subscription only; never waits for a service worker that may not exist. */
async function currentSubscription(): Promise<PushSubscription | null> {
  if (getRestPushSupport() !== 'supported') return null
  const registration = await navigator.serviceWorker.getRegistration()
  return registration ? registration.pushManager.getSubscription() : null
}

async function saveThisDevice(): Promise<void> {
  const { endpoint, keys } = (await getPushSubscription()).toJSON()
  if (!endpoint || !keys?.p256dh || !keys.auth) throw new Error(t('social.errors.noPushKeys'))
  await savePushSubscription(endpoint, keys.p256dh, keys.auth, getLocale())
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  return Promise.race([promise, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Timed out')), milliseconds))])
}

/** Asks for permission and registers this device for friend requests and high-fives. False when blocked. */
export async function enableFriendPush(userId: string): Promise<boolean> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  await saveThisDevice()
  await setSetting(db, ENABLED_KEY_PREFIX + userId, true)
  return true
}

/** Stops friend notifications on this device; stays on if the server can't be told. Rest alerts keep working. */
export async function disableFriendPush(userId: string): Promise<void> {
  const subscription = await currentSubscription()
  if (subscription) await removePushSubscription(subscription.endpoint)
  await setSetting(db, ENABLED_KEY_PREFIX + userId, false)
}

/**
 * On sign-out: unregisters this device. If the server can't be reached in time, drops the browser
 * subscription instead, so the old account's notifications can't reach whoever uses the device next.
 * Rest alerts subscribe again the next time they're needed.
 */
export async function stopFriendPushOnSignOut(): Promise<void> {
  syncedUsers.clear()
  const subscription = await currentSubscription()
  if (!subscription) return
  try {
    await withTimeout(removePushSubscription(subscription.endpoint), SIGN_OUT_TIMEOUT_MS)
  } catch {
    await subscription.unsubscribe().catch(() => false)
  }
}

/** Re-registers this device once per sign-in and language, so a renewed subscription keeps working in the right language. */
export function syncFriendPush(userId: string): void {
  const syncKey = `${userId}:${getLocale()}`
  if (syncedUsers.has(syncKey) || getRestPushSupport() !== 'supported') return
  syncedUsers.add(syncKey)
  void (async () => {
    if (!(await isFriendPushEnabled(userId)) || Notification.permission !== 'granted') return
    await saveThisDevice()
  })().catch(() => syncedUsers.delete(syncKey))
}
