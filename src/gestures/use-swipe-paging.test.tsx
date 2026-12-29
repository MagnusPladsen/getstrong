import { render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { touchDrag } from '@/test/touch-gestures'
import { useSwipePaging } from './use-swipe-paging'

const LAST_PAGE = 2

function Pager({ isDisabled = false }: { isDisabled?: boolean }) {
  const [page, setPage] = useState(1)
  const paging = useSwipePaging({
    onPrevious: () => setPage((current) => current - 1),
    onNext: () => setPage((current) => current + 1),
    canGoPrevious: page > 0,
    canGoNext: page < LAST_PAGE,
    isDisabled,
  })
  return (
    <div ref={paging.ref} data-testid="pages">
      <p>Page {page}</p>
      <input aria-label="Name" />
      <div data-no-swipe="" data-testid="map">
        Map
      </div>
    </div>
  )
}

const MIDDLE = { x: 200, y: 100 }

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true })
})

test('should go to the next page on a swipe to the left', async () => {
  render(<Pager />)
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 80, y: 104 })
  expect(await screen.findByText('Page 2')).toBeInTheDocument()
})

test('should go to the previous page on a swipe to the right', async () => {
  render(<Pager />)
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 320, y: 96 })
  expect(await screen.findByText('Page 0')).toBeInTheDocument()
})

test('should stay on the page when the finger barely moves sideways', async () => {
  render(<Pager />)
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 180, y: 100 })
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(screen.getByText('Page 1')).toBeInTheDocument()
})

test('should leave an up or down drag to the page scroll', async () => {
  render(<Pager />)
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 170, y: 300 })
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(screen.getByText('Page 1')).toBeInTheDocument()
})

test('should not go past the last page', async () => {
  render(<Pager />)
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 80, y: 100 })
  expect(await screen.findByText('Page 2')).toBeInTheDocument()
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 80, y: 100 })
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(screen.getByText('Page 2')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByTestId('pages').style.transform).toBe(''))
})

test('should ignore swipes that start in a text field, a marked area or at the screen edge', async () => {
  render(<Pager />)
  touchDrag(screen.getByRole('textbox', { name: 'Name' }), MIDDLE, { x: 80, y: 100 })
  touchDrag(screen.getByTestId('map'), MIDDLE, { x: 80, y: 100 })
  touchDrag(screen.getByTestId('pages'), { x: 6, y: 100 }, { x: 200, y: 100 })
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(screen.getByText('Page 1')).toBeInTheDocument()
})

test('should do nothing while disabled', async () => {
  render(<Pager isDisabled />)
  touchDrag(screen.getByTestId('pages'), MIDDLE, { x: 80, y: 100 })
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(screen.getByText('Page 1')).toBeInTheDocument()
})
