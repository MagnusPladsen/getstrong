// Resend webhook: forwards mail sent to the GetStrong address on to the owner's inbox.
const FORWARDED_ADDRESS = 'getstrong@pladsen.dev'
const MAX_AGE_SECONDS = 300

interface ReceivedEvent {
  type: string
  data: { email_id: string; to?: string[]; received_for?: string[] }
}

interface ReceivedEmail {
  from: string
  subject?: string
  html?: string | null
  text?: string | null
  authentication?: { spf?: string; dkim?: string; dmarc?: string } | null
  attachments?: { filename?: string }[]
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
}

/** Checks the Svix signature Resend puts on every webhook. */
async function isSignedByResend(request: Request, body: string, secret: string): Promise<boolean> {
  const id = request.headers.get('svix-id')
  const timestamp = request.headers.get('svix-timestamp')
  const signatures = request.headers.get('svix-signature')
  if (!id || !timestamp || !signatures) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false
  const key = await crypto.subtle.importKey('raw', base64ToBytes(secret.replace(/^whsec_/, '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${body}`))
  const expected = btoa(String.fromCharCode(...new Uint8Array(signed)))
  return signatures.split(' ').some((entry) => entry.split(',')[1] === expected)
}

/** "Name <a@b.c>" or "a@b.c" → "a@b.c", lower case. */
function bareAddress(address: string): string {
  return (address.match(/<([^>]+)>/)?.[1] ?? address).trim().toLowerCase()
}

async function resend(path: string, apiKey: string, init?: RequestInit): Promise<Response> {
  return fetch(`https://api.resend.com${path}`, { ...init, headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' } })
}

async function forward(emailId: string, apiKey: string, to: string): Promise<void> {
  const response = await resend(`/emails/receiving/${emailId}`, apiKey)
  if (!response.ok) throw new Error(`fetch failed: ${response.status}`)
  const email = (await response.json()) as ReceivedEmail
  const isVerified = email.authentication?.dmarc === 'pass' || (email.authentication?.spf === 'pass' && email.authentication?.dkim === 'pass')
  const sender = `${email.from}${isVerified ? '' : ' (unverified sender)'}`
  const attachmentNote = email.attachments?.length ? `\n\n(${email.attachments.length} attachment(s) not forwarded. Open them in Resend.)` : ''
  const sent = await resend('/emails', apiKey, {
    method: 'POST',
    body: JSON.stringify({
      from: `GetStrong inbox <${FORWARDED_ADDRESS}>`,
      to: [to],
      reply_to: email.from,
      subject: `${isVerified ? '' : '[Unverified] '}Fwd: ${email.subject ?? '(no subject)'}`,
      text: `From: ${sender}\n\n${email.text ?? ''}${attachmentNote}`,
      ...(email.html ? { html: `<p style="color:#71717a;font-size:12px">From: ${sender.replace(/[<>&"']/g, '')}</p><hr>${email.html}` } : {}),
    }),
  })
  if (!sent.ok) throw new Error(`send failed: ${sent.status}`)
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response('Use POST.', { status: 405 })
  const apiKey = Deno.env.get('RESEND_API_KEY')
  const secret = Deno.env.get('RESEND_WEBHOOK_SECRET')
  const to = Deno.env.get('FEEDBACK_TO')
  if (!apiKey || !secret || !to) return new Response('Not configured.', { status: 500 })
  const body = await request.text()
  if (!(await isSignedByResend(request, body, secret))) return new Response('Bad signature.', { status: 401 })

  const event = JSON.parse(body) as ReceivedEvent
  const recipients = [...(event.data.to ?? []), ...(event.data.received_for ?? [])].map(bareAddress)
  if (event.type !== 'email.received' || !recipients.includes(FORWARDED_ADDRESS)) return new Response('Ignored.')
  try {
    await forward(event.data.email_id, apiKey, to)
  } catch (error) {
    console.error(JSON.stringify({ event: 'forward_failed', reason: String(error) }))
    return new Response('Forward failed.', { status: 502 })
  }
  return new Response('Forwarded.')
})
