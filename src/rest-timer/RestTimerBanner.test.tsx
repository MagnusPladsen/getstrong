import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RestTimerBanner, { RestFlash } from './RestTimerBanner'
import { REST_FINISHED_EVENT } from './rest-alert'
import { startRest } from './rest-timer'

const START = 1_000_000

afterEach(() => vi.useRealTimers())

test('shows the remaining time and the three controls', async () => {
  const user = userEvent.setup()
  const onAdjust = vi.fn()
  const onSkip = vi.fn()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(START + 6_000)
  render(<RestTimerBanner state={startRest(90, START)} onAdjust={onAdjust} onSkip={onSkip} />)

  expect(screen.getByText('1:24')).toBeInTheDocument()
  expect(screen.getByRole('progressbar', { name: 'Rest remaining' })).toHaveAttribute('aria-valuenow', '84')
  await user.click(screen.getByRole('button', { name: '−15s' }))
  await user.click(screen.getByRole('button', { name: '+15s' }))
  await user.click(screen.getByRole('button', { name: 'Skip' }))
  expect(onAdjust.mock.calls).toEqual([[-15], [15]])
  expect(onSkip).toHaveBeenCalledTimes(1)
})

test('flashes full screen on rest-finished and then goes away', async () => {
  render(<RestFlash />)
  expect(screen.queryByTestId('rest-flash')).not.toBeInTheDocument()
  act(() => {
    window.dispatchEvent(new Event(REST_FINISHED_EVENT))
  })
  expect(screen.getByTestId('rest-flash')).toHaveClass('pointer-events-none')
  await waitFor(() => expect(screen.queryByTestId('rest-flash')).not.toBeInTheDocument(), { timeout: 1500 })
})

test('publishes its height for the page padding and removes it on unmount', () => {
  const { unmount } = render(<RestTimerBanner state={startRest(90, START)} onAdjust={() => {}} onSkip={() => {}} />)
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('0px')
  unmount()
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('')
})

test('should carry the class that places it above the tab bar and the minimised workout', () => {
  render(<RestTimerBanner state={startRest(90, START)} onAdjust={() => {}} onSkip={() => {}} />)
  const banner = screen.getByRole('region', { name: 'Rest timer' })
  expect(banner).toHaveClass('gs-rest-banner', 'fixed')
  // The position comes from index.css, where the sizes of the bars under it are known.
  expect(banner.style.bottom).toBe('')
  for (const name of ['−15s', '+15s', 'Skip']) expect(screen.getByRole('button', { name })).toHaveClass('whitespace-nowrap')
})

test('should be the bottom edge of the workout drawer when placed in the sheet', () => {
  render(<RestTimerBanner state={startRest(90, START)} onAdjust={() => {}} onSkip={() => {}} placement="sheet" />)
  const banner = screen.getByRole('region', { name: 'Rest timer' })
  // Inside the sheet, so it travels with it; not fixed to the screen.
  expect(banner).toHaveClass('gs-rest-banner-in-sheet', 'absolute', 'bottom-0')
  expect(banner).not.toHaveClass('fixed', 'gs-rest-banner')
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('0px')
})

test('should keep no room on screen while it is out of sight with the minimised drawer', () => {
  const props = { state: startRest(90, START), onAdjust: () => {}, onSkip: () => {}, placement: 'sheet' as const }
  const { rerender } = render(<RestTimerBanner {...props} isOnScreen={false} />)
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('')
  rerender(<RestTimerBanner {...props} isOnScreen />)
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('0px')
  rerender(<RestTimerBanner {...props} isOnScreen={false} />)
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('')
})
