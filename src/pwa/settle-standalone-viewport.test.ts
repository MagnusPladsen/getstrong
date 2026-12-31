import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { measureLaunchGap, settleStandaloneViewport } from './settle-standalone-viewport'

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

function setSizes(screenHeight: number, innerHeight: number) {
  Object.defineProperty(window, 'screen', { value: { height: screenHeight, width: 390 }, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: innerHeight, configurable: true })
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true })
}

test('should measure how far short of the screen the viewport is, and ignore a difference too large to be the launch fault', () => {
  setSizes(844, 785)
  expect(measureLaunchGap()).toBe(59)
  setSizes(844, 844)
  expect(measureLaunchGap()).toBe(0)
  setSizes(844, 500)
  expect(measureLaunchGap()).toBe(0)
})

test('should move the bottom bars down by the gap in an installed app, and back when the viewport is right again', () => {
  setStandalone(true)
  setSizes(844, 785)
  settleStandaloneViewport()
  expect(document.documentElement.style.getPropertyValue('--gs-launch-gap')).toBe('59px')
  setSizes(844, 844)
  window.dispatchEvent(new Event('resize'))
  expect(document.documentElement.style.getPropertyValue('--gs-launch-gap')).toBe('0px')
})
