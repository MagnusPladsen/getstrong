import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '@/db/db'
import { MeasurementsSection } from './MeasurementsSection'

beforeEach(async () => {
  await Promise.all([db.journal.clear(), db.settings.clear()])
})

test('should render nothing without any measurements', async () => {
  await db.journal.put({ date: '2026-12-01', bodyweightKg: 80, notes: '', updatedAt: 1 })
  const { container } = render(<MeasurementsSection />)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(container).toBeEmptyDOMElement()
})

test('should offer only the measurements that were logged and chart the chosen one', async () => {
  await db.journal.bulkPut([
    { date: '2026-12-01', bodyFatPercent: 20, measurementsCm: { waist: 84 }, notes: '', updatedAt: 1 },
    { date: '2026-12-08', bodyFatPercent: 19, measurementsCm: { waist: 82 }, notes: '', updatedAt: 2 },
  ])
  render(<MeasurementsSection />)

  const choices = await screen.findByRole('group', { name: 'Measurement' })
  expect(within(choices).getAllByRole('button').map((button) => button.textContent)).toEqual(['Body fat', 'Waist'])
  await userEvent.click(within(choices).getByRole('button', { name: 'Waist' }))
  expect(within(choices).getByRole('button', { name: 'Waist' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('img', { name: /Waist/ })).toBeInTheDocument()
})
