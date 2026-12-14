import { db } from '@/db/db'
import { resetLocaleForTests } from '@/i18n/locale-store'
import { disableFriendPush, enableFriendPush, isFriendPushEnabled, stopFriendPushOnSignOut, syncFriendPush } from './friend-push'

const api = vi.hoisted(() => ({ save: vi.fn(async () => undefined), remove: vi.fn(async (): Promise<void> => undefined) }))
const subscription = {
  endpoint: 'https://web.push.apple.com/device',
  toJSON: () => ({ endpoint: 'https://web.push.apple.com/device', keys: { p256dh: 'pkey', auth: 'akey' } }),
  unsubscribe: vi.fn(async () => true),
}

vi.mock('./social-api', () => ({ savePushSubscription: api.save, removePushSubscription: api.remove }))
vi.mock('@/rest-timer/rest-push', () => ({ getPushSubscription: async () => subscription, getRestPushSupport: () => 'supported' }))

beforeEach(async () => {
  await db.settings.clear()
  api.save.mockClear()
  api.remove.mockReset()
  subscription.unsubscribe.mockClear()
  vi.stubGlobal('Notification', { requestPermission: async () => 'granted', permission: 'granted' })
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration: async () => ({ pushManager: { getSubscription: async () => subscription } }) },
  })
})

afterEach(() => vi.unstubAllGlobals())

test('should register this device with its push keys when turned on', async () => {
  await enableFriendPush('anna')
  expect(api.save).toHaveBeenCalledWith('https://web.push.apple.com/device', 'pkey', 'akey', 'en')
})

test('should stay off when notifications are blocked', async () => {
  vi.stubGlobal('Notification', { requestPermission: async () => 'denied', permission: 'denied' })
  expect([await enableFriendPush('anna'), await isFriendPushEnabled('anna'), api.save.mock.calls.length]).toEqual([false, false, 0])
})

test('should keep the switch per account so someone else on the device is not enrolled', async () => {
  await enableFriendPush('anna')
  expect([await isFriendPushEnabled('anna'), await isFriendPushEnabled('bodil')]).toEqual([true, false])
})

test('should unregister this device when turned off', async () => {
  await enableFriendPush('anna')
  await disableFriendPush('anna')
  expect([await isFriendPushEnabled('anna'), api.remove.mock.calls[0]]).toEqual([false, ['https://web.push.apple.com/device']])
})

test('should stay on when the server could not be told to stop', async () => {
  await enableFriendPush('anna')
  api.remove.mockRejectedValueOnce(new Error('offline'))
  await expect(disableFriendPush('anna')).rejects.toThrow('offline')
  expect(await isFriendPushEnabled('anna')).toBe(true)
})

test('should drop the browser subscription when sign-out cannot reach the server', async () => {
  api.remove.mockRejectedValueOnce(new Error('offline'))
  await stopFriendPushOnSignOut()
  expect(subscription.unsubscribe).toHaveBeenCalledTimes(1)
})

test('should register again after signing out and back in without a reload', async () => {
  await enableFriendPush('anna')
  syncFriendPush('anna')
  await vi.waitFor(() => expect(api.save).toHaveBeenCalledTimes(2))
  await stopFriendPushOnSignOut()
  syncFriendPush('anna')
  await vi.waitFor(() => expect(api.save).toHaveBeenCalledTimes(3))
})

test('should register again in the new language after switching language', async () => {
  await enableFriendPush('anna')
  resetLocaleForTests('pl')
  syncFriendPush('anna')
  await vi.waitFor(() => expect(api.save).toHaveBeenLastCalledWith('https://web.push.apple.com/device', 'pkey', 'akey', 'pl'))
  resetLocaleForTests('en')
})

test('should finish sign-out when no service worker is registered', async () => {
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => undefined } })
  await expect(stopFriendPushOnSignOut()).resolves.toBeUndefined()
})
