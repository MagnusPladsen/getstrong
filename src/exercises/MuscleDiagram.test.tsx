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

test('MuscleDiagram fills primary muscles solid and stripes secondary ones', () => {
  const { container } = render(<MuscleDiagram primary={['chest']} secondary={['triceps']} />)
  const hatched = container.querySelectorAll('g[fill^="url(#"]')
  expect(hatched.length).toBeGreaterThan(0)
  expect(container.querySelectorAll('pattern').length).toBeGreaterThan(0)
  expect(container.querySelector('[data-swatch="solid"]')).toBeInTheDocument()
  expect(container.querySelector('[data-swatch="hatched"]')).toBeInTheDocument()
})

test('MuscleDiagram leaves the secondary legend out when nothing is striped', () => {
  const { container } = render(<MuscleDiagram primary={['chest']} secondary={[]} />)
  expect(container.querySelector('[data-swatch="hatched"]')).not.toBeInTheDocument()
  expect(container.querySelectorAll('pattern')).toHaveLength(0)
})
