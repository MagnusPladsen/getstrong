import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SwipeToDelete } from './SwipeToDelete'

function drag(element: Element, deltaX: number, deltaY = 0, pointerType = 'touch') {
  const common = { pointerId: 1, pointerType, isPrimary: true }
  fireEvent.pointerDown(element, { ...common, clientX: 300, clientY: 100 })
  fireEvent.pointerMove(element, { ...common, clientX: 300 + deltaX / 2, clientY: 100 + deltaY / 2 })
  fireEvent.pointerMove(element, { ...common, clientX: 300 + deltaX, clientY: 100 + deltaY })
  fireEvent.pointerUp(element, { ...common, clientX: 300 + deltaX, clientY: 100 + deltaY })
}

function renderRow(onDelete: () => void | boolean | Promise<boolean>, isDisabled = false) {
  render(
    <SwipeToDelete label="Delete" role="listitem" onDelete={onDelete} isDisabled={isDisabled}>
      <button type="button">Leg day</button>
    </SwipeToDelete>,
  )
  return screen.getByRole('listitem')
}

test('should delete after a long swipe to the left', async () => {
  const onDelete = vi.fn()
  drag(renderRow(onDelete), -220)
  await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1))
})

test('should not delete after a short swipe', () => {
  const onDelete = vi.fn()
  drag(renderRow(onDelete), -40)
  expect(onDelete).not.toHaveBeenCalled()
})

test('should ignore swipes to the right and mostly vertical drags', () => {
  const onDelete = vi.fn()
  const row = renderRow(onDelete)
  drag(row, 220)
  drag(row, -60, 300)
  expect(onDelete).not.toHaveBeenCalled()
})

test('should ignore the mouse, so text can still be selected on a computer', () => {
  const onDelete = vi.fn()
  drag(renderRow(onDelete), -220, 0, 'mouse')
  expect(onDelete).not.toHaveBeenCalled()
})

test('should do nothing while disabled', () => {
  const onDelete = vi.fn()
  drag(renderRow(onDelete, true), -220)
  expect(onDelete).not.toHaveBeenCalled()
})

test('should bring the row back when the delete is cancelled', async () => {
  const onDelete = vi.fn().mockResolvedValue(false)
  const row = renderRow(onDelete)
  drag(row, -220)
  await waitFor(() => expect(onDelete).toHaveBeenCalled())
  const content = screen.getByRole('button', { name: 'Leg day' }).parentElement as HTMLElement
  await waitFor(() => expect(content.style.transform).toBe(''))
  expect(row.style.height).toBe('')
})

test('should swallow the click that ends a swipe', () => {
  const onClick = vi.fn()
  render(
    <SwipeToDelete label="Delete" role="listitem" onDelete={() => false}>
      <button type="button" onClick={onClick}>Leg day</button>
    </SwipeToDelete>,
  )
  const button = screen.getByRole('button', { name: 'Leg day' })
  drag(button, -30)
  fireEvent.click(button)
  expect(onClick).not.toHaveBeenCalled()
  fireEvent.click(button)
  expect(onClick).toHaveBeenCalledTimes(1)
})
