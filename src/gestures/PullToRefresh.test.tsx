import { render, screen, waitFor } from '@testing-library/react'
import { touchDrag } from '@/test/touch-gestures'
import { PullToRefresh } from './PullToRefresh'

const TOP = { x: 200, y: 120 }

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', { value, configurable: true })
}

afterEach(() => setScrollY(0))

test('should reload when the page is pulled down far enough from the top', async () => {
  const onRefresh = vi.fn(() => Promise.resolve())
  render(<PullToRefresh onRefresh={onRefresh} />)
  touchDrag(document.body, TOP, { x: 204, y: 320 })
  await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1))
  expect(await screen.findByText('Refreshing')).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByText('Refreshing')).not.toBeInTheDocument(), { timeout: 2000 })
})

test('should not reload after a short pull', async () => {
  const onRefresh = vi.fn()
  render(<PullToRefresh onRefresh={onRefresh} />)
  touchDrag(document.body, TOP, { x: 200, y: 180 })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(onRefresh).not.toHaveBeenCalled()
})

test('should not reload when the page is scrolled down', async () => {
  const onRefresh = vi.fn()
  setScrollY(240)
  render(<PullToRefresh onRefresh={onRefresh} />)
  touchDrag(document.body, TOP, { x: 200, y: 320 })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(onRefresh).not.toHaveBeenCalled()
})

test('should not reload on a sideways drag or while disabled', async () => {
  const onRefresh = vi.fn()
  const { rerender } = render(<PullToRefresh onRefresh={onRefresh} />)
  touchDrag(document.body, TOP, { x: 380, y: 140 })
  rerender(<PullToRefresh onRefresh={onRefresh} isDisabled />)
  touchDrag(document.body, TOP, { x: 200, y: 320 })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(onRefresh).not.toHaveBeenCalled()
})
