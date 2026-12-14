// @vitest-environment node
import { isPushServiceEndpoint, isSameSecret, MAX_REST_MS, parseCancelRequest, parseScheduleRequest, parseSocialRequest } from './validation'

const NOW = 1_000_000
const APPLE = 'https://web.push.apple.com/abc123'
const FCM = 'https://fcm.googleapis.com/fcm/send/xyz'

describe('isPushServiceEndpoint', () => {
  it('should accept the major push services', () => {
    expect([APPLE, FCM, 'https://wns2-db5p.notify.windows.com/w/?token=1'].every(isPushServiceEndpoint)).toBe(true)
  })

  it('should reject other hosts, lookalikes and plain http', () => {
    const rejected = ['https://evil.example/web.push.apple.com', 'https://web.push.apple.com.evil.example/x', 'http://fcm.googleapis.com/x', 'nope']
    expect(rejected.some(isPushServiceEndpoint)).toBe(false)
  })
})

describe('parseScheduleRequest', () => {
  it('should accept a future rest end within an hour', () => {
    expect(parseScheduleRequest({ endpoint: APPLE, endsAt: NOW + 90_000 }, NOW)).toEqual({
      ok: true,
      value: { endpoint: APPLE, endsAt: NOW + 90_000 },
    })
  })

  it('should reject an end time in the past or too far ahead', () => {
    const past = parseScheduleRequest({ endpoint: APPLE, endsAt: NOW - 1 }, NOW)
    const tooFar = parseScheduleRequest({ endpoint: APPLE, endsAt: NOW + MAX_REST_MS + 1 }, NOW)
    expect([past.ok, tooFar.ok]).toEqual([false, false])
  })

  it('should reject a missing endpoint', () => {
    expect(parseScheduleRequest({ endsAt: NOW + 1000 }, NOW).ok).toBe(false)
  })
})

describe('parseCancelRequest', () => {
  it('should accept a known endpoint and reject garbage', () => {
    expect([parseCancelRequest({ endpoint: FCM }).ok, parseCancelRequest('x').ok]).toEqual([true, false])
  })
})

describe('parseSocialRequest', () => {
  const subscription = { endpoint: 'https://web.push.apple.com/abc', p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) }
  const message = { title: 'High-five', body: '@anna high-fived your workout', url: '/notifications', tag: 'high-five' }

  const englishDevice = { ...subscription, locale: 'en' }

  it('should accept a friend notification for known push services', () => {
    expect(parseSocialRequest({ subscriptions: [subscription], message })).toEqual({ ok: true, value: { subscriptions: [englishDevice], invalidEndpoints: [], message } })
  })

  it('should keep each device language and fall back to English for unknown ones', () => {
    const parsed = parseSocialRequest({ subscriptions: [{ ...subscription, locale: 'nb' }, { ...subscription, locale: 'de' }], message })
    expect(parsed.ok && parsed.value.subscriptions.map((device) => device.locale)).toEqual(['nb', 'en'])
  })

  it('should read the event behind the message and drop a malformed username', () => {
    const highFive = parseSocialRequest({ subscriptions: [subscription], message: { ...message, kind: 'high-five', username: 'anna_b', target: 'level' } })
    expect(highFive.ok && highFive.value.message.event).toEqual({ kind: 'high-five', username: 'anna_b', target: 'level' })
    const odd = parseSocialRequest({ subscriptions: [subscription], message: { ...message, kind: 'high-five', username: '<b>x</b>' } })
    expect(odd.ok && odd.value.message.event).toBeUndefined()
  })

  it('should skip endpoints outside the push services and report them, still reaching the other devices', () => {
    const outside = { ...subscription, endpoint: 'https://evil.example/x' }
    expect(parseSocialRequest({ subscriptions: [outside, subscription], message })).toEqual({
      ok: true,
      value: { subscriptions: [englishDevice], invalidEndpoints: ['https://evil.example/x'], message },
    })
  })

  it('should refuse links that leave the app', () => {
    expect(parseSocialRequest({ subscriptions: [subscription], message: { ...message, url: '//evil.example' } }).ok).toBe(false)
  })

  it('should accept the tags the database sends, kind plus sender id', () => {
    const tag = 'friend-accepted-62222222-2222-2222-2222-222222222222'
    expect(parseSocialRequest({ subscriptions: [subscription], message: { ...message, tag } }).ok).toBe(true)
  })

  it('should refuse overlong text', () => {
    expect(parseSocialRequest({ subscriptions: [subscription], message: { ...message, body: 'x'.repeat(161) } }).ok).toBe(false)
  })
})

describe('isSameSecret', () => {
  const secret = 's'.repeat(40)
  it('should match only the exact secret', () => {
    expect([isSameSecret(secret, secret), isSameSecret(`${secret}x`, secret), isSameSecret('', secret)]).toEqual([true, false, false])
  })

  it('should refuse when no strong secret is configured', () => {
    expect(isSameSecret('', '')).toBe(false)
  })
})
