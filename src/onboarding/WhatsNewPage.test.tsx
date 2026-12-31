import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { groupByRelease, latestRelease, WHATS_NEW } from '@/home/whats-new'
import { t } from '@/i18n/translate'
import { WHATS_NEW_SEEN_KEY, resetFirstRunForTests } from './first-run-store'
import WhatsNewPage from './WhatsNewPage'

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/whats-new']}>
      <WhatsNewPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  resetFirstRunForTests()
})

it('should list every entry, grouped under its release date', () => {
  renderPage()
  expect(screen.getAllByRole('listitem')).toHaveLength(WHATS_NEW.length)
  expect(screen.getAllByRole('region')).toHaveLength(groupByRelease().length)
  expect(screen.getByRole('region', { name: '31 December 2026' })).toBeInTheDocument()
})

it('should link each line to the place it is about', () => {
  renderPage()
  const entry = WHATS_NEW[0]!
  expect(screen.getByRole('link', { name: t(entry.textKey) })).toHaveAttribute('href', entry.to)
})

it('should show the build version', () => {
  renderPage()
  expect(screen.getByText(/^Version \d{4}-\d{2}-\d{2} · \w+$/)).toBeInTheDocument()
})

it('should mark the latest release as seen', () => {
  renderPage()
  expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(latestRelease())
})
