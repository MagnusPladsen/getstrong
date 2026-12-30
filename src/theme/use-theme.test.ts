import { act, renderHook } from '@testing-library/react'
import { warmFiguresAfterThemeSwitch } from '@/pwa/warm-figures'
import { useTheme } from './use-theme'

vi.mock('@/pwa/warm-figures', () => ({ warmFiguresAfterThemeSwitch: vi.fn() }))

beforeEach(() => {
  localStorage.clear()
  vi.mocked(warmFiguresAfterThemeSwitch).mockClear()
})

test('should warm the other figure set when the theme goes from dark to light', () => {
  const { result } = renderHook(() => useTheme())

  act(() => result.current.setTheme('sage-light'))

  expect(warmFiguresAfterThemeSwitch).toHaveBeenCalledTimes(1)
})

test('should not warm figures when the new theme uses the same set', () => {
  localStorage.setItem('gs-theme', 'sage-light')
  const { result } = renderHook(() => useTheme())

  act(() => result.current.setTheme('cute-pink'))

  expect(warmFiguresAfterThemeSwitch).not.toHaveBeenCalled()
})
