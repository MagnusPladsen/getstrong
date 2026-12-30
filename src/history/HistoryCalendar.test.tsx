import { render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import type { FinishedSessionSummary } from '@/session/session-repo'
import { touchDrag } from '@/test/touch-gestures'
import { monthOf } from './calendar'
import { HistoryCalendar } from './HistoryCalendar'

function summary(id: string, name: string, startedAt: number): FinishedSessionSummary {
  return { session: { id, name, startedAt, endedAt: startedAt + 1, comment: '' }, durationMs: 1, exerciseCount: 1, volumeKg: 0 }
}

const NOW = new Date(2026, 11, 8, 12).getTime()

function CalendarWithState({ sessions }: { sessions: FinishedSessionSummary[] }) {
  const [cursor, setCursor] = useState(monthOf(NOW))
  return <HistoryCalendar sessions={sessions} now={NOW} cursor={cursor} onCursorChange={setCursor} />
}

function renderCalendar(sessions: FinishedSessionSummary[]) {
  render(
    <MemoryRouter>
      <CalendarWithState sessions={sessions} />
    </MemoryRouter>,
  )
  return screen.getByRole('region', { name: 'Calendar' })
}

test('should link training days to their workout and leave other days plain', () => {
  const calendar = renderCalendar([summary('push', 'Push Day', new Date(2026, 11, 3, 18).getTime())])
  const link = within(calendar).getByRole('link', { name: 'Thursday 3 December: Push Day' })
  expect(link).toHaveAttribute('href', '/history/push')
  expect(within(calendar).getAllByRole('link')).toHaveLength(1)
})

test('should show a count on a day with two workouts and list them in a sheet, earliest first', async () => {
  const calendar = renderCalendar([
    summary('pull', 'Pull Day', new Date(2026, 11, 3, 18).getTime()),
    summary('push', 'Push Day', new Date(2026, 11, 3, 7).getTime()),
  ])
  expect(within(calendar).queryByRole('link')).not.toBeInTheDocument()
  const day = within(calendar).getByRole('button', { name: 'Thursday 3 December: Pull Day, Push Day' })
  expect(day).toHaveTextContent('32')
  await userEvent.click(day)

  const sheet = await screen.findByRole('dialog', { name: 'Thursday 3 December' })
  const links = within(sheet).getAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['/history/push', '/history/pull'])
  expect(links[0]).toHaveTextContent('Push Day')
})

test('should page back to the first trained month and no further', async () => {
  const calendar = renderCalendar([summary('legs', 'Leg Day', new Date(2026, 10, 20, 18).getTime())])
  expect(within(calendar).getByRole('button', { name: 'Next month' })).toBeDisabled()
  await userEvent.click(within(calendar).getByRole('button', { name: 'Previous month' }))
  expect(within(calendar).getByRole('heading', { name: 'November 2026' })).toBeInTheDocument()
  expect(within(calendar).getByRole('link', { name: /Leg Day/ })).toBeInTheDocument()
  expect(within(calendar).getByRole('button', { name: 'Previous month' })).toBeDisabled()
})

test('should page months with a sideways swipe on the days', async () => {
  const calendar = renderCalendar([summary('legs', 'Leg Day', new Date(2026, 10, 20, 18).getTime())])
  const days = within(calendar).getByText('8').parentElement as HTMLElement

  touchDrag(days, { x: 120, y: 200 }, { x: 300, y: 204 })
  expect(await within(calendar).findByRole('heading', { name: 'November 2026' })).toBeInTheDocument()
  touchDrag(days, { x: 300, y: 200 }, { x: 120, y: 204 })
  expect(await within(calendar).findByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
})
