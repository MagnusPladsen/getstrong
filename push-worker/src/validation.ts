export const MAX_REST_MS = 60 * 60 * 1000

const PUSH_SERVICE_HOSTS = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'notify.windows.com',
]

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isPushServiceEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string') return false
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return false
  }
  if (url.protocol !== 'https:') return false
  return PUSH_SERVICE_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
}

export function parseScheduleRequest(body: unknown, now: number): Parsed<{ endpoint: string; endsAt: number }> {
  if (!isRecord(body)) return { ok: false, error: 'Body must be an object' }
  if (!isPushServiceEndpoint(body.endpoint)) return { ok: false, error: 'Unknown push endpoint' }
  const { endsAt } = body
  if (typeof endsAt !== 'number' || !Number.isFinite(endsAt)) return { ok: false, error: 'endsAt must be a number' }
  if (endsAt <= now || endsAt > now + MAX_REST_MS) return { ok: false, error: 'endsAt out of range' }
  return { ok: true, value: { endpoint: body.endpoint, endsAt } }
}

export function parseCancelRequest(body: unknown): Parsed<{ endpoint: string }> {
  if (!isRecord(body) || !isPushServiceEndpoint(body.endpoint)) return { ok: false, error: 'Unknown push endpoint' }
  return { ok: true, value: { endpoint: body.endpoint } }
}

const MAX_SUBSCRIPTIONS = 10
const KEY_PATTERN = /^[A-Za-z0-9_-]{16,120}$/
const TEXT_LIMITS = { title: 80, body: 160, url: 100, tag: 64 } as const

export interface SocialSubscription {
  endpoint: string
  p256dh: string
  auth: string
}

export interface SocialMessage {
  title: string
  body: string
  /** An in-app path such as `/notifications`. */
  url: string
  tag: string
}

function parseSubscription(value: unknown): SocialSubscription | undefined {
  if (!isRecord(value) || !isPushServiceEndpoint(value.endpoint)) return undefined
  if (typeof value.p256dh !== 'string' || !KEY_PATTERN.test(value.p256dh)) return undefined
  if (typeof value.auth !== 'string' || !KEY_PATTERN.test(value.auth)) return undefined
  return { endpoint: value.endpoint, p256dh: value.p256dh, auth: value.auth }
}

function parseMessage(value: unknown): SocialMessage | undefined {
  if (!isRecord(value)) return undefined
  const fields = Object.keys(TEXT_LIMITS) as (keyof typeof TEXT_LIMITS)[]
  const isValidText = fields.every((field) => typeof value[field] === 'string' && value[field].length > 0 && value[field].length <= TEXT_LIMITS[field])
  if (!isValidText || !(value.url as string).startsWith('/') || (value.url as string).startsWith('//')) return undefined
  return { title: value.title as string, body: value.body as string, url: value.url as string, tag: value.tag as string }
}

/** A friend notification sent by the database: who to reach and what to say. */
export function parseSocialRequest(body: unknown): Parsed<{ subscriptions: SocialSubscription[]; message: SocialMessage }> {
  if (!isRecord(body) || !Array.isArray(body.subscriptions)) return { ok: false, error: 'Body must list subscriptions' }
  if (body.subscriptions.length === 0 || body.subscriptions.length > MAX_SUBSCRIPTIONS) return { ok: false, error: 'Wrong number of subscriptions' }
  const subscriptions = body.subscriptions.map(parseSubscription)
  if (subscriptions.some((item) => item === undefined)) return { ok: false, error: 'Invalid subscription' }
  const message = parseMessage(body.message)
  if (!message) return { ok: false, error: 'Invalid message' }
  return { ok: true, value: { subscriptions: subscriptions as SocialSubscription[], message } }
}

/** Compares a presented bearer secret without leaking where it differs. */
export function isSameSecret(presented: string, expected: string): boolean {
  if (expected.length < 32) return false
  const presentedBytes = new TextEncoder().encode(presented)
  const expectedBytes = new TextEncoder().encode(expected)
  let difference = presentedBytes.length ^ expectedBytes.length
  for (let index = 0; index < expectedBytes.length; index += 1) difference |= expectedBytes[index] ^ (presentedBytes[index] ?? 0)
  return difference === 0
}
