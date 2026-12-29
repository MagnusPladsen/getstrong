import { act, fireEvent, render, screen } from '@testing-library/react'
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

describe('PlateSheet gestures', () => {
  afterEach(() => vi.useRealTimers())

  it('should keep adding weight while the plus button is held', () => {
    vi.useFakeTimers()
    render(<PlateSheet initialWeight={100} unit="kg" onClose={() => {}} />)
    const more = screen.getByRole('button', { name: 'More weight' })

    fireEvent.pointerDown(more)
    act(() => vi.advanceTimersByTime(400 + 90 * 3))
    fireEvent.pointerUp(more)
    fireEvent.click(more)
    expect(screen.getByText('110')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText('110')).toBeInTheDocument()
  })

  it('should close when the backdrop is tapped', async () => {
    const onClose = vi.fn()
    render(<PlateSheet initialWeight={100} unit="kg" onClose={onClose} />)
    await userEvent.click(screen.getByRole('dialog', { name: 'Plates' }).parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
