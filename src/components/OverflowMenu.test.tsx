import { render, screen, within } from '@testing-library/react'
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

describe('OverflowMenu on a touch screen', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('should open the actions as a bottom sheet named after the button', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    const sheet = screen.getByRole('dialog', { name: 'Options' })
    expect(within(sheet).getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('should run the picked action and close the sheet', async () => {
    const items = renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    await userEvent.click(screen.getByRole('button', { name: 'Move up' }))
    expect(items[0].onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should close without running anything on Cancel', async () => {
    const items = renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(items.every((item) => item.onSelect.mock.calls.length === 0)).toBe(true)
  })
})
