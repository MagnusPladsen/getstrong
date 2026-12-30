import { checkForUpdate } from './check-for-update'

function stubServiceWorker(registration: unknown) {
  const container = { getRegistration: vi.fn().mockResolvedValue(registration), addEventListener: vi.fn() }
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true })
  return container
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker')
})

describe('checkForUpdate', () => {
  it('should report unavailable when the app has no service worker', async () => {
    expect(await checkForUpdate()).toBe('unavailable')
  })

  it('should report current when the server has nothing newer', async () => {
    const update = vi.fn().mockResolvedValue(undefined)
    stubServiceWorker({ update, waiting: null, installing: null })
    expect(await checkForUpdate()).toBe('current')
    expect(update).toHaveBeenCalled()
  })

  it('should switch to a waiting version and reload when it takes over', async () => {
    const worker = { state: 'installed', postMessage: vi.fn(), addEventListener: vi.fn() }
    const container = stubServiceWorker({ update: vi.fn().mockResolvedValue(undefined), waiting: worker, installing: null })
    const reload = vi.fn()
    expect(await checkForUpdate(reload)).toBe('updating')
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(container.addEventListener).toHaveBeenCalledWith('controllerchange', reload, { once: true })
  })

  it('should report unavailable when the check fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    stubServiceWorker({ update: vi.fn().mockRejectedValue(new Error('offline')) })
    expect(await checkForUpdate()).toBe('unavailable')
  })
})
