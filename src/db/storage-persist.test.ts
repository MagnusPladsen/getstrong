import { afterEach, describe, expect, it, vi } from 'vitest'
import { getPersistenceStatus, requestPersistentStorage } from './storage-persist'

function stubStorage(storage: Partial<StorageManager> | undefined) {
  Object.defineProperty(navigator, 'storage', { value: storage, configurable: true })
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'storage')
})

describe('requestPersistentStorage', () => {
  it('returns unsupported when navigator.storage is missing', async () => {
    stubStorage(undefined)
    expect(await requestPersistentStorage()).toBe('unsupported')
  })

  it('returns granted when persist resolves true', async () => {
    const persist = vi.fn().mockResolvedValue(true)
    stubStorage({ persist, persisted: vi.fn().mockResolvedValue(false) })
    expect(await requestPersistentStorage()).toBe('granted')
    expect(persist).toHaveBeenCalledOnce()
  })

  it('returns denied when persist resolves false', async () => {
    stubStorage({ persist: vi.fn().mockResolvedValue(false), persisted: vi.fn().mockResolvedValue(false) })
    expect(await requestPersistentStorage()).toBe('denied')
  })

  it('returns granted without asking when already persisted', async () => {
    const persist = vi.fn()
    stubStorage({ persist, persisted: vi.fn().mockResolvedValue(true) })
    expect(await requestPersistentStorage()).toBe('granted')
    expect(persist).not.toHaveBeenCalled()
  })
})

describe('getPersistenceStatus', () => {
  it('returns unsupported when persisted is missing', async () => {
    stubStorage({})
    expect(await getPersistenceStatus()).toBe('unsupported')
  })

  it('returns granted when persisted is true', async () => {
    stubStorage({ persisted: vi.fn().mockResolvedValue(true) })
    expect(await getPersistenceStatus()).toBe('granted')
  })

  it('returns not-granted when persisted is false', async () => {
    stubStorage({ persisted: vi.fn().mockResolvedValue(false) })
    expect(await getPersistenceStatus()).toBe('not-granted')
  })
})
