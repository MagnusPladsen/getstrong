import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { SortableList } from './SortableList'

const ROW_HEIGHT_PX = 40
const ROW_STEP_PX = 50

function Harness({ onReorder }: { onReorder: (fromIndex: number, toIndex: number) => void }) {
  const [items, setItems] = useState(['Squat', 'Bench', 'Row', 'Curl'])
  return (
    <SortableList
      items={items}
      getKey={(item) => item}
      getLabel={(item) => `Move ${item}`}
      announceMove={(item, position, total) => `${item} moved to position ${position} of ${total}`}
      onReorder={(fromIndex, toIndex) => {
        onReorder(fromIndex, toIndex)
        setItems((current) => {
          const next = [...current]
          next.splice(toIndex, 0, ...next.splice(fromIndex, 1))
          return next
        })
      }}
      renderItem={(item, handle) => (
        <div>
          <span data-testid="name">{item}</span>
          {handle}
        </div>
      )}
    />
  )
}

function shownOrder(): string[] {
  return screen.getAllByTestId('name').map((element) => element.textContent ?? '')
}

/** jsdom lays nothing out, so give each row a place on the page: 40px tall, one every 50px. */
function layOutRows() {
  screen.getAllByRole('listitem').forEach((row, index) => {
    row.getBoundingClientRect = () => new DOMRect(0, index * ROW_STEP_PX, 300, ROW_HEIGHT_PX)
  })
}

test('should move an item down and up with the arrow keys on its handle', async () => {
  const user = userEvent.setup()
  const onReorder = vi.fn()
  render(<Harness onReorder={onReorder} />)

  screen.getByRole('button', { name: 'Move Squat' }).focus()
  await user.keyboard('{ArrowDown}')
  expect(onReorder).toHaveBeenLastCalledWith(0, 1)
  expect(shownOrder()).toEqual(['Bench', 'Squat', 'Row', 'Curl'])
  expect(screen.getByText('Squat moved to position 2 of 4')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Move Squat' })).toHaveFocus()

  await user.keyboard('{ArrowUp}')
  expect(onReorder).toHaveBeenLastCalledWith(1, 0)
  expect(shownOrder()).toEqual(['Squat', 'Bench', 'Row', 'Curl'])
})

test('should not move the first item up or the last item down', async () => {
  const user = userEvent.setup()
  const onReorder = vi.fn()
  render(<Harness onReorder={onReorder} />)

  screen.getByRole('button', { name: 'Move Squat' }).focus()
  await user.keyboard('{ArrowUp}')
  screen.getByRole('button', { name: 'Move Curl' }).focus()
  await user.keyboard('{ArrowDown}')
  expect(onReorder).not.toHaveBeenCalled()
})

test('should reorder once when an item is dragged by its handle and dropped', () => {
  const onReorder = vi.fn()
  render(<Harness onReorder={onReorder} />)
  layOutRows()
  const handle = screen.getByRole('button', { name: 'Move Curl' })

  fireEvent.pointerDown(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 170 })
  fireEvent.pointerMove(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 90 })
  fireEvent.pointerMove(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 10 })
  expect(onReorder).not.toHaveBeenCalled()
  fireEvent.pointerUp(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 10 })

  expect(onReorder).toHaveBeenCalledTimes(1)
  expect(onReorder).toHaveBeenCalledWith(3, 0)
  expect(shownOrder()).toEqual(['Curl', 'Squat', 'Bench', 'Row'])
})

test('should leave the order alone when a drag is cancelled or dropped where it began', () => {
  const onReorder = vi.fn()
  render(<Harness onReorder={onReorder} />)
  layOutRows()
  const handle = screen.getByRole('button', { name: 'Move Bench' })

  fireEvent.pointerDown(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 70 })
  fireEvent.pointerMove(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 160 })
  fireEvent.pointerCancel(handle, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientY: 160 })

  fireEvent.pointerDown(handle, { pointerId: 2, isPrimary: true, pointerType: 'touch', clientY: 70 })
  fireEvent.pointerMove(handle, { pointerId: 2, isPrimary: true, pointerType: 'touch', clientY: 76 })
  fireEvent.pointerUp(handle, { pointerId: 2, isPrimary: true, pointerType: 'touch', clientY: 76 })

  expect(onReorder).not.toHaveBeenCalled()
  expect(shownOrder()).toEqual(['Squat', 'Bench', 'Row', 'Curl'])
})
