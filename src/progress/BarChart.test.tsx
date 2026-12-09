import { render, screen } from '@testing-library/react'
import { BarChart } from './BarChart'

describe('BarChart', () => {
  it('should label the scale 0 when every bar is zero', () => {
    render(<BarChart label="Volume lifted" bars={[{ key: 'a', label: 'W1', value: 0 }]} formatValue={(value) => `${value} kg`} />)
    expect(screen.getByRole('img', { name: 'Volume lifted: highest 0 kg, latest 0 kg' })).toHaveTextContent('0 kg')
  })
})
