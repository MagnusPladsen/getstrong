import { DurableObject } from 'cloudflare:workers'
import { encryptPushPayload } from './encrypt'
import { localizeMessage } from './messages'
import { readLimitedJson } from './read-limited-json'
import { isSameSecret, parseCancelRequest, parseScheduleRequest, parseSocialRequest, type SocialSubscription } from './validation'
import { sendEmptyPush, sendEncryptedPush, type VapidKeys } from './vapid'

export interface Env {
  REST_ALARMS: DurableObjectNamespace<RestAlarm>
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_JWK: string
  VAPID_SUBJECT: string
  ALLOWED_ORIGINS: string
  RATE_LIMITER: RateLimit
  /** Shared with the database trigger that asks for friend notifications. */
  SOCIAL_PUSH_SECRET?: string
}

const MAX_BODY_BYTES = 4096
const GONE_STATUSES = [404, 410]

function vapidKeys(env: Env): VapidKeys {
  return { publicKey: env.VAPID_PUBLIC_KEY, privateJwk: JSON.parse(env.VAPID_PRIVATE_JWK), subject: env.VAPID_SUBJECT }
}

export class RestAlarm extends DurableObject<Env> {
  async schedule(endpoint: string, endsAt: number): Promise<void> {
    await this.ctx.storage.put('endpoint', endpoint)
    await this.ctx.storage.setAlarm(endsAt)
  }

  async cancel(): Promise<void> {
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }

  async alarm(): Promise<void> {
    const endpoint = await this.ctx.storage.get<string>('endpoint')
    await this.ctx.storage.deleteAll()
    if (!endpoint) return
    const response = await sendEmptyPush(endpoint, vapidKeys(this.env), Math.floor(Date.now() / 1000))
    if (!response.ok && !GONE_STATUSES.includes(response.status)) {
      console.error({ message: 'push failed', status: response.status, host: new URL(endpoint).hostname })
    }
  }
}

function isAllowedOrigin(request: Request, env: Env): boolean {
  return env.ALLOWED_ORIGINS.split(',').includes(request.headers.get('Origin') ?? '')
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? ''
  if (!isAllowedOrigin(request, env)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function alarmFor(env: Env, endpoint: string): DurableObjectStub<RestAlarm> {
  return env.REST_ALARMS.get(env.REST_ALARMS.idFromName(endpoint))
}

async function handleRest(request: Request, env: Env): Promise<Response> {
  const body = await readLimitedJson(request, MAX_BODY_BYTES)
  if (request.method === 'PUT') {
    const parsed = parseScheduleRequest(body, Date.now())
    if (!parsed.ok) return new Response(parsed.error, { status: 400 })
    await alarmFor(env, parsed.value.endpoint).schedule(parsed.value.endpoint, parsed.value.endsAt)
    return new Response(null, { status: 204 })
  }
  const parsed = parseCancelRequest(body)
  if (!parsed.ok) return new Response(parsed.error, { status: 400 })
  await alarmFor(env, parsed.value.endpoint).cancel()
  return new Response(null, { status: 204 })
}

const MAX_SOCIAL_BODY_BYTES = 8192

/** Friend notifications from the database trigger: encrypted so the text shows on the lock screen. */
async function handleSocial(request: Request, env: Env): Promise<Response> {
  const presented = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  if (!isSameSecret(presented, env.SOCIAL_PUSH_SECRET ?? '')) return new Response('Forbidden', { status: 403 })
  const parsed = parseSocialRequest(await readLimitedJson(request, MAX_SOCIAL_BODY_BYTES))
  if (!parsed.ok) return new Response(parsed.error, { status: 400 })
  const { message } = parsed.value
  const nowSec = Math.floor(Date.now() / 1000)
  const results = await Promise.all(
    parsed.value.subscriptions.map((subscription) => pushToDevice(subscription, JSON.stringify(localizeMessage(message, subscription.locale)), env, nowSec)),
  )
  const gone = [...parsed.value.invalidEndpoints, ...results.filter((endpoint) => endpoint !== undefined)]
  return Response.json({ gone })
}

/** Sends to one device; returns its endpoint when the device is gone for good, so the database drops it. */
async function pushToDevice(subscription: SocialSubscription, payload: string, env: Env, nowSec: number): Promise<string | undefined> {
  let body: Uint8Array<ArrayBuffer>
  try {
    body = await encryptPushPayload(subscription, payload)
  } catch {
    return subscription.endpoint
  }
  try {
    const response = await sendEncryptedPush(subscription.endpoint, vapidKeys(env), body, nowSec)
    if (GONE_STATUSES.includes(response.status)) return subscription.endpoint
    if (!response.ok) console.error({ message: 'social push failed', status: response.status, host: new URL(subscription.endpoint).hostname })
  } catch (error) {
    console.error({ message: 'social push unreachable', host: new URL(subscription.endpoint).hostname, error: String(error) })
  }
  return undefined
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname: path } = new URL(request.url)
    if (path === '/social' && request.method === 'POST') return handleSocial(request, env)
    const cors = corsHeaders(request, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    const { pathname } = new URL(request.url)
    if (pathname !== '/rest' || !['PUT', 'DELETE'].includes(request.method)) {
      return new Response('Not found', { status: 404, headers: cors })
    }
    if (!isAllowedOrigin(request, env)) return new Response('Forbidden', { status: 403 })
    const { success } = await env.RATE_LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' })
    if (!success) return new Response('Too many requests', { status: 429, headers: cors })
    const response = await handleRest(request, env)
    for (const [name, value] of Object.entries(cors)) response.headers.set(name, value)
    return response
  },
} satisfies ExportedHandler<Env>
