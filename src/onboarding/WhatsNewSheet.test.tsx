import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { WhatsNewItem } from '@/home/whats-new'
import { WHATS_NEW_SHEET_LIMIT, WhatsNewSheet } from './WhatsNewSheet'

const items: WhatsNewItem[] = Array.from({ length: WHATS_NEW_SHEET_LIMIT + 3 }, (_, index) => ({
  id: `n${index}`,
  since: index < 2 ? '2026-12-29' : '2026-12-14',
  textKey: 'home.whatsNew.items.sync',
  to: `/place-${index}`,
}))

function renderSheet() {
  render(
    <MemoryRouter>
      <WhatsNewSheet items={items} />
    </MemoryRouter>,
  )
  return screen.getByRole('dialog', { name: 'What’s new' })
}

it('should show only the newest few entries and point to the full list', () => {
  const sheet = renderSheet()
  expect(within(sheet).getAllByRole('listitem')).toHaveLength(WHATS_NEW_SHEET_LIMIT)
  expect(within(sheet).getByRole('link', { name: 'See everything' })).toHaveAttribute('href', '/whats-new')
})

it('should group the entries under each release date, newest first', () => {
  const sheet = renderSheet()
  expect(within(sheet).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['29 December 2026', '14 December 2026'])
})
