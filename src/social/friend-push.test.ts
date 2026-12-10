import { db } from '@/db/db'
import { disableFriendPush, enableFriendPush, isFriendPushEnabled } from './friend-push'

const api = vi.hoisted(() => ({ save: vi.fn(async () => undefined), remove: vi.fn(async () => undefined) }))
const subscription = { endpoint: 'https://web.push.apple.com/device', toJSON: () => ({ endpoint: 'https://web.push.apple.com/device', keys: { p256dh: 'pkey', auth: 'akey' } }) }

vi.mock('./social-api', () => ({ savePushSubscription: api.save, removePushSubscription: api.remove }))
vi.mock('@/rest-timer/rest-push', () => ({ getPushSubscription: async () => subscription, getRestPushSupport: () => 'supported' }))

beforeEach(async () => {
  await db.settings.clear()
  api.save.mockClear()
  api.remove.mockClear()
  vi.stubGlobal('Notification', { requestPermission: async () => 'granted', permission: 'granted' })
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => subscription } }) },
  })
})

afterEach(() => vi.unstubAllGlobals())

test('should register this device with its push keys when turned on', async () => {
  await enableFriendPush()
  expect(api.save).toHaveBeenCalledWith('https://web.push.apple.com/device', 'pkey', 'akey')
})

test('should stay off when notifications are blocked', async () => {
  vi.stubGlobal('Notification', { requestPermission: async () => 'denied', permission: 'denied' })
  expect([await enableFriendPush(), await isFriendPushEnabled(), api.save.mock.calls.length]).toEqual([false, false, 0])
})

test('should unregister this device when turned off', async () => {
  await enableFriendPush()
  await disableFriendPush()
  expect([await isFriendPushEnabled(), api.remove.mock.calls[0]]).toEqual([false, ['https://web.push.apple.com/device']])
})
