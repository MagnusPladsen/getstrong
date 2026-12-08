import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OverflowMenu } from './OverflowMenu'

function renderMenu() {
  const items = [
    { label: 'Move up', onSelect: vi.fn() },
    { label: 'Remove', onSelect: vi.fn() },
  ]
  render(<OverflowMenu label="Options" items={items} />)
  return items
}

describe('OverflowMenu', () => {
  it('should focus the first item when opened', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    expect(screen.getByRole('menuitem', { name: 'Move up' })).toHaveFocus()
  })

  it('should move focus with the arrow keys', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Remove' })).toHaveFocus()
  })

  it('should return focus to the button when closed with Escape', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Options' })).toHaveFocus()
  })
})
