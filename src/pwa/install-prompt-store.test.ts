import { captureInstallPrompt, hasInstallPrompt, promptInstall, subscribeToInstallPrompt } from './install-prompt-store'

function fakeInstallEvent() {
  const event = new Event('beforeinstallprompt', { cancelable: true })
  const prompt = vi.fn(() => Promise.resolve())
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) })
  return { event, prompt }
}

const target = new EventTarget() as unknown as Window
captureInstallPrompt(target)

test('should hold the prompt fired before any component subscribes', () => {
  target.dispatchEvent(fakeInstallEvent().event)
  expect(hasInstallPrompt()).toBe(true)
})

test('should stop the browser mini-infobar by preventing the default', () => {
  const { event } = fakeInstallEvent()
  target.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
})

test('should show the prompt once and then clear it', async () => {
  const { event, prompt } = fakeInstallEvent()
  target.dispatchEvent(event)
  await promptInstall()
  expect([prompt.mock.calls.length, hasInstallPrompt()]).toEqual([1, false])
})

test('should notify subscribers and clear on appinstalled', () => {
  const listener = vi.fn()
  const unsubscribe = subscribeToInstallPrompt(listener)
  target.dispatchEvent(fakeInstallEvent().event)
  target.dispatchEvent(new Event('appinstalled'))
  unsubscribe()
  expect([listener.mock.calls.length, hasInstallPrompt()]).toEqual([2, false])
})
