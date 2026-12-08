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
