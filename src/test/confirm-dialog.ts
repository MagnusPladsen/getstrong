import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** Answers the app's "Are you sure?" dialog and returns its title. */
export async function answerConfirm(user: UserEvent, choice: 'confirm' | 'cancel'): Promise<string> {
  const dialog = await screen.findByRole('alertdialog')
  const title = within(dialog).getByRole('heading').textContent ?? ''
  const buttons = within(dialog).getAllByRole('button')
  await user.click(choice === 'cancel' ? buttons[0] : buttons[1])
  return title
}
