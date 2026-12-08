// @vitest-environment node
import { createVapidToken } from './vapid'

function fromBase64Url(value: string): Uint8Array {
  return Uint8Array.from(Buffer.from(value, 'base64url'))
}

test('should sign a VAPID token the public key verifies', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url')

  const token = await createVapidToken('https://web.push.apple.com/abc', { publicKey, privateJwk, subject: 'https://example.com' }, 1000)
  const [header, claims, signature] = token.split('.')

  const isValid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    pair.publicKey,
    fromBase64Url(signature),
    new TextEncoder().encode(`${header}.${claims}`),
  )
  expect(isValid).toBe(true)
})

test('should set the audience to the push service origin', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign'])
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const token = await createVapidToken('https://fcm.googleapis.com/fcm/send/x', { publicKey: 'k', privateJwk, subject: 'https://example.com' }, 1000)
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
  expect(claims).toEqual({ aud: 'https://fcm.googleapis.com', exp: 1000 + 43_200, sub: 'https://example.com' })
})
