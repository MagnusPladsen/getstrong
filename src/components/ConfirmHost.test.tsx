import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { confirmAction } from '@/lib/confirm-action'
import { ConfirmHost } from './ConfirmHost'

function ask() {
  render(<ConfirmHost />)
  return confirmAction({ title: 'Delete this workout?', message: 'This can’t be undone.', confirmLabel: 'Delete workout' })
}

test('should ask in an alert dialog with Cancel focused', async () => {
  void ask()
  const dialog = await screen.findByRole('alertdialog', { name: 'Delete this workout?' })
  expect(dialog).toHaveAccessibleDescription('This can’t be undone.')
  // Focus moves in an effect, which can land a tick after the dialog shows up in the DOM.
  await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus())
})

test('should resolve true when the action is confirmed', async () => {
  const answer = ask()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete workout' }))
  await expect(answer).resolves.toBe(true)
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

test('should count Escape as Cancel', async () => {
  const answer = ask()
  await screen.findByRole('alertdialog')
  await userEvent.keyboard('{Escape}')
  await expect(answer).resolves.toBe(false)
})

test('should count a tap outside the sheet as Cancel', async () => {
  const answer = ask()
  const dialog = await screen.findByRole('alertdialog')
  await userEvent.click(dialog.parentElement as HTMLElement)
  await expect(answer).resolves.toBe(false)
})
