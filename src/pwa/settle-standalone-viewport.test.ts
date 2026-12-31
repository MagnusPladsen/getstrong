import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { settleStandaloneViewport } from './settle-standalone-viewport'

function setStandalone(value: boolean) {
  Object.defineProperty(navigator, 'standalone', { value, configurable: true })
}

beforeEach(() => {
  vi.useFakeTimers()
  document.head.innerHTML = '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />'
  window.scrollTo = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  setStandalone(false)
})

test('should leave the page alone in a browser tab', () => {
  setStandalone(false)
  settleStandaloneViewport()
  vi.runAllTimers()
  expect(window.scrollTo).not.toHaveBeenCalled()
})

test('should make an installed app measure the screen again after launch, and leave the viewport as it was', () => {
  setStandalone(true)
  const resized = vi.fn()
  window.addEventListener('resize', resized)
  settleStandaloneViewport()
  vi.runAllTimers()
  window.removeEventListener('resize', resized)
  expect(window.scrollTo).toHaveBeenCalledWith(0, 1)
  expect(resized).toHaveBeenCalled()
  expect(document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content).toBe('width=device-width, initial-scale=1.0, viewport-fit=cover')
})
