// @vitest-environment node
import { deriveContentKeys, encryptPushPayload } from './encrypt'

async function makeSubscriber() {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
  const publicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const auth = crypto.getRandomValues(new Uint8Array(16))
  return { pair, publicRaw, auth, keys: { p256dh: Buffer.from(publicRaw).toString('base64url'), auth: Buffer.from(auth).toString('base64url') } }
}

/** What a browser does on receipt, written out to check the sender side. */
async function decrypt(body: Uint8Array, subscriber: Awaited<ReturnType<typeof makeSubscriber>>): Promise<string> {
  const salt = body.slice(0, 16)
  const keyLength = body[20]
  const senderPublic = body.slice(21, 21 + keyLength)
  const senderKey = await crypto.subtle.importKey('raw', senderPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: senderKey }, subscriber.pair.privateKey, 256))
  const { contentKey, nonce } = await deriveContentKeys(ecdhSecret, subscriber.auth, subscriber.publicRaw, senderPublic, salt)
  const aesKey = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['decrypt'])
  const record = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aesKey, body.slice(21 + keyLength)))
  expect(record.at(-1)).toBe(2)
  return new TextDecoder().decode(record.slice(0, -1))
}

test('should encrypt a message only the subscriber can read', async () => {
  const subscriber = await makeSubscriber()
  const body = await encryptPushPayload(subscriber.keys, '{"title":"High-five"}')
  expect(await decrypt(body, subscriber)).toBe('{"title":"High-five"}')
})

test('should write the aes128gcm header with a 4096 record size and the sender key', async () => {
  const subscriber = await makeSubscriber()
  const body = await encryptPushPayload(subscriber.keys, 'hi')
  expect([new DataView(body.buffer).getUint32(16), body[20], body[21]]).toEqual([4096, 65, 4])
})
