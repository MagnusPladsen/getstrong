import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FigurePreview } from './FigurePreview'

test('should show both poses of a standing figure side by side', () => {
  const { container } = render(<FigurePreview exerciseId="Barbell_Squat" exerciseName="Barbell Squat" onOpen={() => {}} />)

  expect(container.querySelector('img')?.parentElement).toHaveStyle({ aspectRatio: '400 / 200' })
  expect(container.querySelector('img')).toHaveStyle({ left: '0%', top: '0%', width: '100%', height: '100%' })
})

test('should show the end pose alone for a lying figure, in a box of the same shape', () => {
  const { container } = render(<FigurePreview exerciseId="Superman" exerciseName="Superman" onOpen={() => {}} />)

  expect(container.querySelector('img')?.parentElement).toHaveStyle({ aspectRatio: '200 / 100' })
  expect(container.querySelector('img')).toHaveStyle({ top: '-100%', height: '200%' })
})

test('should open the how-to when the drawing is tapped', async () => {
  const onOpen = vi.fn()
  const { container } = render(<FigurePreview exerciseId="Barbell_Squat" exerciseName="Barbell Squat" onOpen={onOpen} />)

  await userEvent.click(container.querySelector('[data-figure-preview]')!)

  expect(onOpen).toHaveBeenCalledOnce()
})
