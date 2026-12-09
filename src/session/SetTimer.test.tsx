import { act, fireEvent, render, screen } from '@testing-library/react'
import type { SetEntry } from '@/db/types'
import { SetTimer } from './SetTimer'

vi.mock('@/rest-timer/rest-alert', () => ({ playRestAlert: vi.fn(), unlockRestAudio: vi.fn() }))

function makeSet(order: number, overrides: Partial<SetEntry> = {}): SetEntry {
  return { id: `set-${order}`, sessionId: 's', sessionExerciseId: 'se', exerciseId: 'plank', order, done: false, ...overrides }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SetTimer', () => {
  it('should finish a planned set when its countdown reaches zero', () => {
    const onComplete = vi.fn()
    render(<SetTimer exerciseName="Plank" sets={[makeSet(0, { durationSec: 30 })]} onComplete={onComplete} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start set 1' }))
    act(() => vi.advanceTimersByTime(30_000))
    expect(onComplete).toHaveBeenCalledWith('set-0', 30)
  })

  it('should save the counted seconds when a stopwatch is stopped', () => {
    const onComplete = vi.fn()
    render(<SetTimer exerciseName="Plank" sets={[makeSet(0)]} onComplete={onComplete} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start set 1' }))
    act(() => vi.advanceTimersByTime(42_000))
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onComplete).toHaveBeenCalledWith('set-0', 42)
  })

  it('should time the first set that is not done', () => {
    render(<SetTimer exerciseName="Plank" sets={[makeSet(0, { done: true }), makeSet(1)]} onComplete={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Start set 2' })).toBeInTheDocument()
  })

  it('should not save anything when the timer is cancelled', () => {
    const onComplete = vi.fn()
    render(<SetTimer exerciseName="Plank" sets={[makeSet(0, { durationSec: 30 })]} onComplete={onComplete} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start set 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel timer' }))
    act(() => vi.advanceTimersByTime(30_000))
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('should name a warm-up set as the warm-up', () => {
    render(<SetTimer exerciseName="Jog" sets={[makeSet(0, { kind: 'warmup', durationSec: 600 })]} onComplete={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Start warm-up' })).toBeInTheDocument()
  })

  it('should hide when every set is done', () => {
    const { container } = render(<SetTimer exerciseName="Plank" sets={[makeSet(0, { done: true })]} onComplete={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })
})
