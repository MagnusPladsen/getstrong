import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { HELP_ARTICLES } from './help-content'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('should list every article on the help page', async () => {
  renderAt('/help')
  for (const article of HELP_ARTICLES) expect(await screen.findByText(article.title)).toBeInTheDocument()
})

test('should show the disclaimer and helplines on mental-health pages', async () => {
  renderAt('/help/body-image')
  expect(await screen.findByRole('note')).toHaveTextContent('not medical advice')
  expect(screen.getByRole('link', { name: 'Call 116 123' })).toHaveAttribute('href', 'tel:116123')
})

test('should list sources on the why-train page', async () => {
  renderAt('/help/why-train')
  expect(await screen.findByRole('region', { name: 'Sources' })).toBeInTheDocument()
})

test('should show not found for an unknown article', async () => {
  renderAt('/help/nope')
  expect(await screen.findByText('Page not found')).toBeInTheDocument()
})

test('should give every mental-health article a source', () => {
  const unsourced = HELP_ARTICLES.filter((article) => article.isMentalHealth && article.sources.length === 0)
  expect(unsourced).toEqual([])
})
