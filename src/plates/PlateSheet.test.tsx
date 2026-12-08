import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PlateSheet from './PlateSheet'

describe('PlateSheet', () => {
  it('should show the plates for each side', () => {
    render(<PlateSheet initialWeight={100} unit="kg" onClose={() => {}} />)
    expect(screen.getByText('Each side: 25 + 15 kg')).toBeInTheDocument()
  })

  it('should recalculate when the weight is raised', async () => {
    render(<PlateSheet initialWeight={100} unit="kg" onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'More weight' }))
    expect(screen.getByText('Each side: 25 + 15 + 1.25 kg')).toBeInTheDocument()
  })
})
