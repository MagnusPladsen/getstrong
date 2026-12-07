import { render, screen } from '@testing-library/react'
import { MuscleDiagram } from './MuscleDiagram'

test('MuscleDiagram labels the worked muscles', () => {
  render(<MuscleDiagram primary={['lats']} secondary={['biceps']} />)
  expect(screen.getByRole('img', { name: /lats.*biceps/i })).toBeInTheDocument()
})

test('MuscleDiagram renders front and back views', () => {
  const { container } = render(<MuscleDiagram primary={['chest']} secondary={[]} />)
  expect(container.querySelectorAll('svg')).toHaveLength(2)
})
