import { fireEvent, render, screen } from '@testing-library/react'
import { LineChart } from './LineChart'

const points = [
  { date: new Date(2026, 11, 1).getTime(), value: 80 },
  { date: new Date(2026, 11, 11).getTime(), value: 79 },
  { date: new Date(2026, 11, 21).getTime(), value: 78.5 },
]
const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true }

function renderChart() {
  render(<LineChart points={points} label="Bodyweight" formatValue={(value) => `${value} kg`} highLabel="High" />)
  const chart = screen.getByRole('img', { name: 'Bodyweight: from 80 kg to 78.5 kg' })
  vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 320, height: 160, right: 320, bottom: 160, x: 0, y: 0, toJSON: () => ({}) })
  return chart
}

test('should show the low and high until a point is picked', () => {
  renderChart()
  expect(screen.getByText('Low 78.5 kg')).toBeInTheDocument()
  expect(screen.getByText('High 80 kg')).toBeInTheDocument()
})

test('should show the date and value of the point nearest to a tap', () => {
  const chart = renderChart()
  fireEvent.pointerDown(chart, { ...touch, clientX: 170, clientY: 80 })
  fireEvent.pointerUp(chart, { ...touch, clientX: 170, clientY: 80 })
  expect(screen.getByText('11 Dec')).toBeInTheDocument()
  expect(screen.getByText('79 kg')).toBeInTheDocument()
  expect(screen.queryByText('Low 78.5 kg')).not.toBeInTheDocument()
})

test('should follow a mouse and let go when it leaves', () => {
  const chart = renderChart()
  fireEvent.pointerMove(chart, { pointerType: 'mouse', clientX: 310, clientY: 80 })
  expect(screen.getByText('78.5 kg')).toBeInTheDocument()
  fireEvent.pointerLeave(chart, { pointerType: 'mouse' })
  expect(screen.getByText('Low 78.5 kg')).toBeInTheDocument()
})
