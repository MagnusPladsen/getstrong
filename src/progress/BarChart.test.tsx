import { fireEvent, render, screen } from '@testing-library/react'
import { BarChart } from './BarChart'

describe('BarChart', () => {
  it('should label the scale 0 when every bar is zero', () => {
    render(<BarChart label="Volume lifted" bars={[{ key: 'a', label: 'W1', value: 0 }]} formatValue={(value) => `${value} kg`} />)
    expect(screen.getByRole('img', { name: 'Volume lifted: highest 0 kg, latest 0 kg' })).toHaveTextContent('0 kg')
  })
})

describe('reading a bar', () => {
  const bars = [
    { key: 'a', label: '7 Dec', value: 100 },
    { key: 'b', label: '14 Dec', value: 250 },
    { key: 'c', label: '21 Dec', value: 180 },
  ]
  const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true }

  function renderChart() {
    render(
      <>
        <BarChart label="Volume lifted" bars={bars} formatValue={(value) => `${value} kg`} />
        <button type="button">Elsewhere</button>
      </>,
    )
    const chart = screen.getByRole('img')
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 300, height: 140, right: 300, bottom: 140, x: 0, y: 0, toJSON: () => ({}) })
    return chart
  }

  function tap(chart: Element, clientX: number) {
    fireEvent.pointerDown(chart, { ...touch, clientX, clientY: 70 })
    fireEvent.pointerUp(chart, { ...touch, clientX, clientY: 70 })
  }

  it('should show the value of the tapped bar', () => {
    const chart = renderChart()
    tap(chart, 150)
    expect(chart).toHaveTextContent('14 Dec · 250 kg')
  })

  it('should follow the finger to other bars once a bar is picked', () => {
    const chart = renderChart()
    tap(chart, 150)
    fireEvent.pointerDown(chart, { ...touch, clientX: 150, clientY: 70 })
    fireEvent.pointerMove(chart, { ...touch, clientX: 280, clientY: 72 })
    expect(chart).toHaveTextContent('21 Dec · 180 kg')
    expect(chart).toHaveAttribute('data-no-swipe')
  })

  it('should not pick a bar while the finger only drags across the chart', () => {
    const chart = renderChart()
    fireEvent.pointerDown(chart, { ...touch, clientX: 150, clientY: 70 })
    fireEvent.pointerMove(chart, { ...touch, clientX: 40, clientY: 72 })
    fireEvent.pointerUp(chart, { ...touch, clientX: 40, clientY: 72 })
    expect(chart).not.toHaveTextContent('·')
    expect(chart).not.toHaveAttribute('data-no-swipe')
  })

  it('should let go on a second tap on the same bar or a press outside the chart', () => {
    const chart = renderChart()
    tap(chart, 150)
    tap(chart, 150)
    expect(chart).not.toHaveTextContent('14 Dec · 250 kg')
    tap(chart, 20)
    expect(chart).toHaveTextContent('7 Dec · 100 kg')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }), touch)
    expect(chart).not.toHaveTextContent('7 Dec · 100 kg')
  })
})
