/** Web Push message encryption (RFC 8291, aes128gcm), so a push can carry its own text. */

const RECORD_SIZE = 4096
const LAST_RECORD_DELIMITER = 2
const encoder = new TextEncoder()

export interface SubscriberKeys {
  /** The browser's P-256 public key, base64url. */
  p256dh: string
  /** The browser's 16-byte auth secret, base64url. */
  auth: string
}

export function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

export async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', ikm as Uint8Array<ArrayBuffer>, 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: salt as Uint8Array<ArrayBuffer>, info: info as Uint8Array<ArrayBuffer> },
    key,
    length * 8,
  )
  return new Uint8Array(bits)
}

/** Derives the content key and nonce both sides agree on. */
export async function deriveContentKeys(ecdhSecret: Uint8Array, authSecret: Uint8Array, receiverPublic: Uint8Array, senderPublic: Uint8Array, salt: Uint8Array) {
  const keyInfo = concatBytes(encoder.encode('WebPush: info\0'), receiverPublic, senderPublic)
  const ikm = await hkdf(authSecret, ecdhSecret, keyInfo, 32)
  return {
    contentKey: await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16),
    nonce: await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12),
  }
}

/** Workers' types spell the reserved `public` field differently; the runtime takes the standard name. */
function ecdhParams(publicKey: CryptoKey): Parameters<typeof crypto.subtle.deriveBits>[0] {
  return { name: 'ECDH', public: publicKey } as unknown as Parameters<typeof crypto.subtle.deriveBits>[0]
}

/** Encrypts one push message body for a subscriber; the result goes out as-is with `Content-Encoding: aes128gcm`. */
export async function encryptPushPayload(subscriber: SubscriberKeys, plaintext: string): Promise<Uint8Array<ArrayBuffer>> {
  const receiverPublic = fromBase64Url(subscriber.p256dh)
  const receiverKey = await crypto.subtle.importKey('raw', receiverPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const sender = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
  const senderPublic = new Uint8Array((await crypto.subtle.exportKey('raw', sender.publicKey)) as ArrayBuffer)
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(ecdhParams(receiverKey), sender.privateKey, 256))
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const { contentKey, nonce } = await deriveContentKeys(ecdhSecret, fromBase64Url(subscriber.auth), receiverPublic, senderPublic, salt)

  const aesKey = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt'])
  const record = concatBytes(encoder.encode(plaintext), Uint8Array.of(LAST_RECORD_DELIMITER))
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, record))

  const header = new Uint8Array(21)
  header.set(salt, 0)
  new DataView(header.buffer).setUint32(16, RECORD_SIZE)
  header[20] = senderPublic.length
  return concatBytes(header, senderPublic, ciphertext)
}
