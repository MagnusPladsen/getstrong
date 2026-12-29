import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { showToast } from '@/lib/toast'
import { ToastHost } from './ToastHost'

afterEach(() => {
  vi.useRealTimers()
})

test('should show a message and take it away after a few seconds', () => {
  vi.useFakeTimers()
  render(<ToastHost />)
  act(() => showToast('Saved to your templates'))
  expect(screen.getByText('Saved to your templates')).toBeInTheDocument()
  act(() => void vi.advanceTimersByTime(4100))
  expect(screen.queryByText('Saved to your templates')).not.toBeInTheDocument()
})

test('should run the action and close when its button is tapped', async () => {
  const user = userEvent.setup()
  const onSelect = vi.fn()
  render(<ToastHost />)
  act(() => showToast({ message: 'Set removed', action: { label: 'Undo', onSelect } }))
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(onSelect).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Set removed')).not.toBeInTheDocument()
})

test('should replace the toast that is showing with a newer one', () => {
  render(<ToastHost />)
  act(() => showToast('First'))
  act(() => showToast('Second'))
  expect(screen.queryByText('First')).not.toBeInTheDocument()
  expect(screen.getByText('Second')).toBeInTheDocument()
})
