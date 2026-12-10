const TOKEN_LIFETIME_SEC = 12 * 60 * 60

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function encodeJson(value: unknown): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(value)))
}

export interface VapidKeys {
  publicKey: string
  privateJwk: JsonWebKey
  subject: string
}

export async function createVapidToken(endpoint: string, keys: VapidKeys, nowSec: number): Promise<string> {
  const unsigned = `${encodeJson({ typ: 'JWT', alg: 'ES256' })}.${encodeJson({
    aud: new URL(endpoint).origin,
    exp: nowSec + TOKEN_LIFETIME_SEC,
    sub: keys.subject,
  })}`
  const key = await crypto.subtle.importKey('jwk', keys.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign',
  ])
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned))
  return `${unsigned}.${toBase64Url(new Uint8Array(signature))}`
}

export async function sendEmptyPush(endpoint: string, keys: VapidKeys, nowSec: number): Promise<Response> {
  const token = await createVapidToken(endpoint, keys, nowSec)
  return fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${token}, k=${keys.publicKey}`,
      TTL: '60',
      Urgency: 'high',
      'Content-Length': '0',
    },
  })
}

/** Sends a push that carries an already encrypted aes128gcm body. */
export async function sendEncryptedPush(endpoint: string, keys: VapidKeys, body: Uint8Array<ArrayBuffer>, nowSec: number): Promise<Response> {
  const token = await createVapidToken(endpoint, keys, nowSec)
  return fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${token}, k=${keys.publicKey}`,
      TTL: '86400',
      Urgency: 'normal',
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
    },
    body,
  })
}
