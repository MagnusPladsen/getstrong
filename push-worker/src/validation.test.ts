// @vitest-environment node
import { isPushServiceEndpoint, MAX_REST_MS, parseCancelRequest, parseScheduleRequest } from './validation'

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
