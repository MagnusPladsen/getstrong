import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WeekRecapCard } from './WeekRecapCard'
import type { WeekRecap } from './week-recap'

const recap: WeekRecap = {
  weekStart: new Date(2026, 11, 7).getTime(),
  workouts: 2,
  weeklyGoal: 3,
  trainedDays: [true, false, true, false, false, false, false],
  durationMs: 2 * 3_600_000,
  volumeKg: 5000,
  sets: 30,
  records: 4,
  xp: 840,
  muscles: [{ muscle: 'chest', sets: 9 }],
}

describe('WeekRecapCard', () => {
  it('should sum up the week on the card', () => {
    render(<WeekRecapCard recap={recap} unit="kg" />)
    expect(screen.getByRole('button', { name: /Watch week recap/ })).toHaveTextContent('2 workouts · +840 XP')
  })

  it('should play the week as a story', async () => {
    render(<WeekRecapCard recap={recap} unit="kg" />)
    await userEvent.click(screen.getByRole('button', { name: /Watch week recap/ }))
    expect(screen.getByRole('dialog', { name: 'Week recap' })).toHaveTextContent('2 of 3 workouts')
  })

  it('should hide when no workout counted this week', () => {
    const { container } = render(<WeekRecapCard recap={{ ...recap, workouts: 0 }} unit="kg" />)
    expect(container).toBeEmptyDOMElement()
  })
})
