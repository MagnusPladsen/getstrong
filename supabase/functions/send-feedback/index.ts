// Saves a bug report or feature request and emails it to the GetStrong owner.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'

const KINDS = { bug: 'Bug', feature: 'Missing feature', other: 'Other' } as const
type Kind = keyof typeof KINDS
const MAX_MESSAGE = 4000
const MAX_PER_HOUR = 5
/** Past this, feedback is still saved but no longer emailed, so a flood can't block real reports or fill the inbox. */
const MAX_EMAILS_PER_HOUR = 50
/** Hard ceiling on anonymous feedback, so a flood can't grow the table; signed-in users only have their own limit. */
const MAX_SAVED_PER_HOUR = 500
const HOUR_MS = 3_600_000

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface Feedback {
  kind: Kind
  message: string
  contactEmail?: string
  page?: string
}

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } })
}

function parseFeedback(input: unknown): Feedback | undefined {
  if (typeof input !== 'object' || input === null) return undefined
  const { kind, message, contactEmail, page } = input as Record<string, unknown>
  if (typeof kind !== 'string' || !(kind in KINDS)) return undefined
  if (typeof message !== 'string' || message.trim().length === 0 || message.length > MAX_MESSAGE) return undefined
  const email = typeof contactEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()) ? contactEmail.trim().slice(0, 320) : undefined
  return { kind: kind as Kind, message: message.trim(), contactEmail: email, page: typeof page === 'string' ? page.slice(0, 200) : undefined }
}

/** The signed-in user, or the client IP as the gateway sees it (not the spoofable left end of x-forwarded-for). */
function senderKey(request: Request, userId?: string): string {
  if (userId) return `user:${userId}`
  const forwarded = request.headers.get('x-forwarded-for')?.split(',').map((part) => part.trim()).filter(Boolean)
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-real-ip') ?? forwarded?.at(-1) ?? 'unknown'
  return `ip:${ip}`
}

async function hashSender(key: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`getstrong-feedback:${key}`))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 64)
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`)
}

async function emailOwner(feedback: Feedback, userAgent: string, userEmail?: string): Promise<void> {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  const to = Deno.env.get('FEEDBACK_TO')
  if (!apiKey || !to) return
  const from = userEmail ?? feedback.contactEmail
  const details = [
    `From: ${from ?? 'anonymous'}${userEmail ? ' (signed in)' : ''}`,
    `Page: ${feedback.page ?? '-'}`,
    `Device: ${userAgent || '-'}`,
  ]
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('FEEDBACK_FROM') ?? 'GetStrong <getstrong@pladsen.dev>',
      to: [to],
      reply_to: from,
      subject: `GetStrong ${KINDS[feedback.kind].toLowerCase()}: ${feedback.message.slice(0, 60).replace(/\s+/g, ' ')}`,
      text: `${feedback.message}\n\n---\n${details.join('\n')}`,
      html: `<p style="white-space:pre-wrap;font-size:15px">${escapeHtml(feedback.message)}</p><hr><p style="color:#71717a;font-size:12px">${details.map(escapeHtml).join('<br>')}</p>`,
    }),
  })
  if (!response.ok) console.error(JSON.stringify({ event: 'feedback_email_failed', status: response.status }))
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })
  if (request.method !== 'POST') return reply(405, { error: 'Use POST.' })
  const feedback = parseFeedback(await request.json().catch(() => undefined))
  if (!feedback) return reply(400, { error: 'Write a message first.' })

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const { data: userData } = await admin.auth.getUser(token)
  const user = userData.user ?? undefined
  const senderHash = await hashSender(senderKey(request, user?.id))

  const since = new Date(Date.now() - HOUR_MS).toISOString()
  const countRecent = () => admin.from('feedback').select('id', { count: 'exact', head: true }).gte('created_at', since)
  const [{ count: senderCount }, { count: totalCount }] = await Promise.all([countRecent().eq('sender_hash', senderHash), countRecent()])
  if ((senderCount ?? 0) >= MAX_PER_HOUR || (!user && (totalCount ?? 0) >= MAX_SAVED_PER_HOUR)) return reply(429, { error: 'Thanks! You’ve sent a lot at once. Try again in an hour.' })
  const isOverEmailCap = (totalCount ?? 0) >= MAX_EMAILS_PER_HOUR

  const userAgent = (request.headers.get('user-agent') ?? '').slice(0, 500)
  const { error } = await admin.from('feedback').insert({
    kind: feedback.kind,
    message: feedback.message,
    contact_email: feedback.contactEmail ?? null,
    user_id: user?.id ?? null,
    page: feedback.page ?? null,
    user_agent: userAgent,
    sender_hash: senderHash,
  })
  if (error) {
    console.error(JSON.stringify({ event: 'feedback_save_failed', code: error.code }))
    return reply(500, { error: 'Couldn’t send. Try again later.' })
  }
  if (!isOverEmailCap) await emailOwner(feedback, userAgent, user?.email)
  return reply(200, { ok: true })
})
