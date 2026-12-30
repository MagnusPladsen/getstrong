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

test('should carry the class that places it: above the tab bar, or flush with the bottom edge in a full-screen workout', () => {
  render(<RestTimerBanner state={startRest(90, START)} onAdjust={() => {}} onSkip={() => {}} />)
  const banner = screen.getByRole('region', { name: 'Rest timer' })
  expect(banner).toHaveClass('gs-rest-banner', 'fixed')
  // The position comes from index.css, so the full-screen rule can override it; an inline style would win over that rule.
  expect(banner.style.bottom).toBe('')
  for (const name of ['−15s', '+15s', 'Skip']) expect(screen.getByRole('button', { name })).toHaveClass('whitespace-nowrap')
})
