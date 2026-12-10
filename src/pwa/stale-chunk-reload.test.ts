import { createStaleChunkHandler } from './stale-chunk-reload'

function fakeStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const values = new Map<string, string>()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value) }
}

function preloadErrorEvent(): Event {
  return new Event('vite:preloadError', { cancelable: true })
}

describe('createStaleChunkHandler', () => {
  it('should reload when a chunk from an older deploy fails to load', () => {
    const reload = vi.fn()
    createStaleChunkHandler(fakeStorage(), reload, () => 1_000)(preloadErrorEvent())
    expect(reload).toHaveBeenCalledOnce()
  })

  it('should not reload again when the last reload was moments ago', () => {
    const reload = vi.fn()
    const storage = fakeStorage()
    createStaleChunkHandler(storage, reload, () => 1_000)(preloadErrorEvent())
    createStaleChunkHandler(storage, reload, () => 5_000)(preloadErrorEvent())
    expect(reload).toHaveBeenCalledOnce()
  })

  it('should reload again once a minute has passed since the last reload', () => {
    const reload = vi.fn()
    const storage = fakeStorage()
    createStaleChunkHandler(storage, reload, () => 1_000)(preloadErrorEvent())
    createStaleChunkHandler(storage, reload, () => 70_000)(preloadErrorEvent())
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
