import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ActionSheet } from './ActionSheet'
import { BottomSheet } from './BottomSheet'

test('should name the dialog after its title and close on Escape', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(
    <BottomSheet title="Set 1" onClose={onClose}>
      <p>Content</p>
    </BottomSheet>,
  )
  expect(screen.getByRole('dialog', { name: 'Set 1' })).toHaveTextContent('Content')
  await user.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('should close when the backdrop is tapped but not when the sheet is', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(
    <BottomSheet title="Set 1" onClose={onClose}>
      <p>Content</p>
    </BottomSheet>,
  )
  await user.click(screen.getByText('Content'))
  expect(onClose).not.toHaveBeenCalled()
  await user.click(screen.getByRole('dialog').parentElement as HTMLElement)
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('should stay open on Escape and backdrop taps when it is not dismissable', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(
    <BottomSheet title="Careful" onClose={onClose} isDismissable={false}>
      <p>Content</p>
    </BottomSheet>,
  )
  await user.keyboard('{Escape}')
  await user.click(screen.getByRole('dialog').parentElement as HTMLElement)
  expect(onClose).not.toHaveBeenCalled()
})

test('should lock page scrolling while open and release it after', () => {
  const { unmount } = render(
    <BottomSheet title="Set 1" onClose={() => {}}>
      <p>Content</p>
    </BottomSheet>,
  )
  expect(document.documentElement.style.overflow).toBe('hidden')
  unmount()
  expect(document.documentElement.style.overflow).toBe('')
})

test('should close after a pull down', () => {
  vi.useFakeTimers()
  const onClose = vi.fn()
  render(
    <BottomSheet title="Set 1" onClose={onClose}>
      <p>Content</p>
    </BottomSheet>,
  )
  const sheet = screen.getByRole('dialog')
  Object.defineProperty(sheet, 'offsetHeight', { value: 400 })
  fireEvent.touchStart(sheet, { touches: [{ clientX: 100, clientY: 100 }] })
  fireEvent.touchMove(sheet, { touches: [{ clientX: 100, clientY: 160 }] })
  fireEvent.touchMove(sheet, { touches: [{ clientX: 100, clientY: 300 }] })
  fireEvent.touchEnd(sheet, { touches: [] })
  vi.runAllTimers()
  vi.useRealTimers()
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('ActionSheet should run the picked action and close', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  const onRemove = vi.fn()
  render(
    <ActionSheet
      title="Set 1"
      onClose={onClose}
      groups={[[{ label: 'Normal', isSelected: true, onSelect: () => {} }], [{ label: 'Remove set', isDestructive: true, onSelect: onRemove }]]}
    />,
  )
  expect(screen.getByRole('button', { name: 'Normal' })).toHaveAttribute('aria-pressed', 'true')
  await user.click(screen.getByRole('button', { name: 'Remove set' }))
  expect(onRemove).toHaveBeenCalledTimes(1)
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('should give focus back to the opener on close, unless something else took it meanwhile', () => {
  render(
    <>
      <button type="button">Opener</button>
      <input aria-label="Note" />
    </>,
  )
  screen.getByRole('button', { name: 'Opener' }).focus()
  const first = render(<BottomSheet title="Menu" onClose={() => {}}><p>Content</p></BottomSheet>)
  first.unmount()
  expect(screen.getByRole('button', { name: 'Opener' })).toHaveFocus()

  const second = render(<BottomSheet title="Menu" onClose={() => {}}><p>Content</p></BottomSheet>)
  screen.getByRole('textbox', { name: 'Note' }).focus()
  second.unmount()
  expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus()
})

test('should take the focus when it opens and keep Tab inside the sheet', async () => {
  const user = userEvent.setup()
  render(
    <>
      <button type="button">Behind</button>
      <BottomSheet title="Menu" onClose={() => {}}>
        <button type="button">First</button>
        <button type="button">Last</button>
      </BottomSheet>
    </>,
  )
  expect(screen.getByRole('dialog', { name: 'Menu' })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: 'First' })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: 'First' })).toHaveFocus()
  await user.tab({ shift: true })
  expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
})

test('should leave Tab to the sheet on top when one sheet opens another', async () => {
  const user = userEvent.setup()
  render(
    <>
      <BottomSheet title="Under" onClose={() => {}}>
        <button type="button">Under button</button>
      </BottomSheet>
      <BottomSheet title="Top" onClose={() => {}}>
        <button type="button">Top one</button>
        <button type="button">Top two</button>
      </BottomSheet>
    </>,
  )
  await user.tab()
  expect(screen.getByRole('button', { name: 'Top one' })).toHaveFocus()
  await user.tab()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Top one' })).toHaveFocus()
})

test('ActionSheet should name itself, mark the current choice and offer Cancel', () => {
  render(<ActionSheet title="Set 2" onClose={() => {}} groups={[[{ label: 'Warm-up', isSelected: true, onSelect: () => {} }, { label: 'Normal', isSelected: false, onSelect: () => {} }]]} />)
  const sheet = screen.getByRole('dialog', { name: 'Set 2' })
  expect(within(sheet).getByRole('button', { name: 'Warm-up' })).toHaveAttribute('aria-pressed', 'true')
  expect(within(sheet).getByRole('button', { name: 'Normal' })).toHaveAttribute('aria-pressed', 'false')
  expect(within(sheet).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
})

test('should close only the sheet on top when Escape is pressed with two open', async () => {
  const user = userEvent.setup()
  const closeUnder = vi.fn()
  const closeTop = vi.fn()
  const { rerender } = render(
    <>
      <BottomSheet title="Under" onClose={closeUnder}>
        <p>Under</p>
      </BottomSheet>
      <BottomSheet title="Top" onClose={closeTop}>
        <p>Top</p>
      </BottomSheet>
    </>,
  )
  await user.keyboard('{Escape}')
  expect([closeUnder.mock.calls.length, closeTop.mock.calls.length]).toEqual([0, 1])
  rerender(
    <BottomSheet title="Under" onClose={closeUnder}>
      <p>Under</p>
    </BottomSheet>,
  )
  await user.keyboard('{Escape}')
  expect([closeUnder.mock.calls.length, closeTop.mock.calls.length]).toEqual([1, 1])
})

test('should keep Escape away from a sheet under one that cannot be dismissed', async () => {
  const user = userEvent.setup()
  const closeUnder = vi.fn()
  render(
    <>
      <BottomSheet title="Under" onClose={closeUnder}>
        <p>Under</p>
      </BottomSheet>
      <BottomSheet title="Top" onClose={() => {}} isDismissable={false}>
        <p>Top</p>
      </BottomSheet>
    </>,
  )
  await user.keyboard('{Escape}')
  expect(closeUnder).not.toHaveBeenCalled()
})

test('should hand Escape to onEscape, also on a sheet that cannot be dismissed, and only while it is on top', async () => {
  const user = userEvent.setup()
  const onEscape = vi.fn()
  const onClose = vi.fn()
  const { rerender } = render(
    <BottomSheet title="Asks first" onClose={onClose} onEscape={onEscape} isDismissable={false}>
      <p>Plan</p>
    </BottomSheet>,
  )
  await user.keyboard('{Escape}')
  expect([onEscape.mock.calls.length, onClose.mock.calls.length]).toEqual([1, 0])
  rerender(
    <>
      <BottomSheet title="Asks first" onClose={onClose} onEscape={onEscape} isDismissable={false}>
        <p>Plan</p>
      </BottomSheet>
      <BottomSheet title="Top" onClose={() => {}}>
        <p>Top</p>
      </BottomSheet>
    </>,
  )
  await user.keyboard('{Escape}')
  expect(onEscape).toHaveBeenCalledTimes(1)
})
