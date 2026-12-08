// @vitest-environment node
import { readLimitedJson } from './read-limited-json'

function streamingRequest(text: string): Request {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text))
      controller.close()
    },
  })
  return new Request('https://push.example/rest', { method: 'PUT', body: stream, duplex: 'half' } as RequestInit)
}

test('should parse a small JSON body', async () => {
  expect(await readLimitedJson(new Request('https://push.example/rest', { method: 'PUT', body: '{"a":1}' }), 100)).toEqual({ a: 1 })
})

test('should reject a declared Content-Length over the limit without reading', async () => {
  const request = new Request('https://push.example/rest', { method: 'PUT', body: '{}', headers: { 'Content-Length': '5000' } })
  expect(await readLimitedJson(request, 100)).toBeUndefined()
})

test('should stop reading a streamed body once it passes the limit', async () => {
  expect(await readLimitedJson(streamingRequest(`{"pad":"${'x'.repeat(500)}"}`), 100)).toBeUndefined()
})

test('should return undefined for invalid JSON', async () => {
  expect(await readLimitedJson(new Request('https://push.example/rest', { method: 'PUT', body: 'nope' }), 100)).toBeUndefined()
})
