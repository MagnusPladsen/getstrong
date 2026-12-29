import { fireEvent, render, screen } from '@testing-library/react'
import { StoryPlayer } from './WorkoutStory'

const SLIDES = ['one', 'two', 'three']
const pointer = { pointerId: 1, pointerType: 'touch', isPrimary: true }

function renderStory(startIndex = 0) {
  const onClose = vi.fn()
  render(
    <StoryPlayer
      label="Workout story"
      caption="Push Day"
      slideKeys={SLIDES}
      renderSlide={(index) => <p data-testid="slide">Slide {SLIDES[index]}</p>}
      startIndex={startIndex}
      onClose={onClose}
    />,
  )
  const surface = screen.getByTestId('slide').parentElement?.parentElement as HTMLElement
  vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 300, height: 600, right: 300, bottom: 600, x: 0, y: 0, toJSON: () => ({}) })
  return { onClose, surface }
}

function drag(surface: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }) {
  fireEvent.pointerDown(surface, { ...pointer, clientX: from.x, clientY: from.y })
  fireEvent.pointerMove(surface, { ...pointer, clientX: (from.x + to.x) / 2, clientY: (from.y + to.y) / 2 })
  fireEvent.pointerMove(surface, { ...pointer, clientX: to.x, clientY: to.y })
  fireEvent.pointerUp(surface, { ...pointer, clientX: to.x, clientY: to.y })
}

test('should go forward on a tap on the right and back on a tap on the left', () => {
  const { surface } = renderStory()
  drag(surface, { x: 250, y: 300 }, { x: 250, y: 300 })
  expect(screen.getByText('Slide two')).toBeInTheDocument()
  drag(surface, { x: 30, y: 300 }, { x: 30, y: 300 })
  expect(screen.getByText('Slide one')).toBeInTheDocument()
})

test('should go forward on a swipe to the left and back on a swipe to the right', () => {
  const { surface } = renderStory()
  drag(surface, { x: 250, y: 300 }, { x: 100, y: 306 })
  expect(screen.getByText('Slide two')).toBeInTheDocument()
  drag(surface, { x: 100, y: 300 }, { x: 250, y: 306 })
  expect(screen.getByText('Slide one')).toBeInTheDocument()
})

test('should close when pulled down far enough', () => {
  const { onClose, surface } = renderStory()
  drag(surface, { x: 150, y: 200 }, { x: 156, y: 420 })
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('should stay open and on the same slide after a short pull down', () => {
  const { onClose, surface } = renderStory(1)
  drag(surface, { x: 150, y: 200 }, { x: 152, y: 236 })
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByText('Slide two')).toBeInTheDocument()
})

test('should close after a swipe forward on the last slide', () => {
  const { onClose, surface } = renderStory(2)
  drag(surface, { x: 250, y: 300 }, { x: 100, y: 300 })
  expect(onClose).toHaveBeenCalledTimes(1)
})
