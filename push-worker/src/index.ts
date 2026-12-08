import { DurableObject } from 'cloudflare:workers'
import { parseCancelRequest, parseScheduleRequest } from './validation'
import { sendEmptyPush, type VapidKeys } from './vapid'

export interface Env {
  REST_ALARMS: DurableObjectNamespace<RestAlarm>
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_JWK: string
  VAPID_SUBJECT: string
  ALLOWED_ORIGINS: string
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

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? ''
  if (!env.ALLOWED_ORIGINS.split(',').includes(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function alarmFor(env: Env, endpoint: string): DurableObjectStub<RestAlarm> {
  return env.REST_ALARMS.get(env.REST_ALARMS.idFromName(endpoint))
}

async function handleRest(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request)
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(request, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    const { pathname } = new URL(request.url)
    if (pathname !== '/rest' || !['PUT', 'DELETE'].includes(request.method)) {
      return new Response('Not found', { status: 404, headers: cors })
    }
    const response = await handleRest(request, env)
    for (const [name, value] of Object.entries(cors)) response.headers.set(name, value)
    return response
  },
} satisfies ExportedHandler<Env>
