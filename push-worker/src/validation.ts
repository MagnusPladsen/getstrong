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

export const PUSH_LOCALES = ['en', 'nb', 'pl'] as const
export type PushLocale = (typeof PUSH_LOCALES)[number]

export interface SocialSubscription {
  endpoint: string
  p256dh: string
  auth: string
  /** The app language on that device; older rows without one get English. */
  locale: PushLocale
}

export const SOCIAL_KINDS = ['high-five', 'friend-request', 'friend-accepted'] as const
export const HIGH_FIVE_TARGETS = ['workout', 'level', 'achievement', 'record'] as const
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/

/** What happened, so the text can be written in each device's language. */
export interface SocialEvent {
  kind: (typeof SOCIAL_KINDS)[number]
  username: string
  target?: (typeof HIGH_FIVE_TARGETS)[number]
}

export interface SocialMessage {
  title: string
  body: string
  /** An in-app path such as `/notifications`. */
  url: string
  tag: string
  event?: SocialEvent
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

function parseEvent(value: Record<string, unknown>): SocialEvent | undefined {
  if (!isOneOf(SOCIAL_KINDS, value.kind) || typeof value.username !== 'string' || !USERNAME_PATTERN.test(value.username)) return undefined
  if (value.kind !== 'high-five') return { kind: value.kind, username: value.username }
  return { kind: value.kind, username: value.username, target: isOneOf(HIGH_FIVE_TARGETS, value.target) ? value.target : 'record' }
}

function parseSubscription(value: unknown): SocialSubscription | undefined {
  if (!isRecord(value) || !isPushServiceEndpoint(value.endpoint)) return undefined
  if (typeof value.p256dh !== 'string' || !KEY_PATTERN.test(value.p256dh)) return undefined
  if (typeof value.auth !== 'string' || !KEY_PATTERN.test(value.auth)) return undefined
  return { endpoint: value.endpoint, p256dh: value.p256dh, auth: value.auth, locale: isOneOf(PUSH_LOCALES, value.locale) ? value.locale : 'en' }
}

function parseMessage(value: unknown): SocialMessage | undefined {
  if (!isRecord(value)) return undefined
  const fields = Object.keys(TEXT_LIMITS) as (keyof typeof TEXT_LIMITS)[]
  const isValidText = fields.every((field) => typeof value[field] === 'string' && value[field].length > 0 && value[field].length <= TEXT_LIMITS[field])
  if (!isValidText || !(value.url as string).startsWith('/') || (value.url as string).startsWith('//')) return undefined
  const message: SocialMessage = { title: value.title as string, body: value.body as string, url: value.url as string, tag: value.tag as string }
  const event = parseEvent(value)
  return event ? { ...message, event } : message
}

export interface SocialRequest {
  subscriptions: SocialSubscription[]
  /** Stored subscriptions no push service can use; reported back so the database drops them. */
  invalidEndpoints: string[]
  message: SocialMessage
}

const MAX_ENDPOINT_LENGTH = 1000

/** A friend notification sent by the database: who to reach and what to say. One bad device never blocks the others. */
export function parseSocialRequest(body: unknown): Parsed<SocialRequest> {
  if (!isRecord(body) || !Array.isArray(body.subscriptions)) return { ok: false, error: 'Body must list subscriptions' }
  if (body.subscriptions.length === 0 || body.subscriptions.length > MAX_SUBSCRIPTIONS) return { ok: false, error: 'Wrong number of subscriptions' }
  const message = parseMessage(body.message)
  if (!message) return { ok: false, error: 'Invalid message' }
  const subscriptions: SocialSubscription[] = []
  const invalidEndpoints: string[] = []
  for (const item of body.subscriptions) {
    const subscription = parseSubscription(item)
    if (subscription) subscriptions.push(subscription)
    else if (isRecord(item) && typeof item.endpoint === 'string' && item.endpoint.length <= MAX_ENDPOINT_LENGTH) invalidEndpoints.push(item.endpoint)
  }
  return { ok: true, value: { subscriptions, invalidEndpoints, message } }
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
