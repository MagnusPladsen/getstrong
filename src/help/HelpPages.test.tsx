import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { helpArticles } from './help-content'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('should list every article on the articles page', async () => {
  renderAt('/articles')
  for (const article of helpArticles()) expect(await screen.findByText(article.title)).toBeInTheDocument()
})

test('should link to all articles from the help page', async () => {
  renderAt('/help')
  expect(await screen.findByRole('link', { name: /^Articles/ })).toHaveAttribute('href', '/articles')
})

test('should keep support articles on the help page', async () => {
  renderAt('/help')
  expect(await screen.findByText('Body image and body dysmorphia')).toBeInTheDocument()
})

test('should show the disclaimer and helplines on mental-health pages', async () => {
  renderAt('/articles/body-image')
  expect(await screen.findByRole('note')).toHaveTextContent('not medical advice')
  expect(screen.getByRole('link', { name: 'Call 116 123' })).toHaveAttribute('href', 'tel:116123')
})

test('should list sources on the why-train page', async () => {
  renderAt('/articles/why-train')
  expect(await screen.findByRole('region', { name: 'Sources' })).toBeInTheDocument()
})

test('should show not found for an unknown article', async () => {
  renderAt('/articles/nope')
  expect(await screen.findByText('Page not found')).toBeInTheDocument()
})

test('should give every article except personal advice a source', () => {
  const unsourced = helpArticles().filter((article) => article.sources.length === 0).map((article) => article.slug)
  expect(unsourced).toEqual(['back-after-a-break'])
})

test('should give every mental-health article a source', () => {
  const unsourced = helpArticles().filter((article) => article.isMentalHealth && article.sources.length === 0)
  expect(unsourced).toEqual([])
})

test('should suggest more articles from the same group at the end of an article', async () => {
  renderAt('/articles/warming-up')
  const more = await screen.findByRole('region', { name: 'More articles' })
  expect(more).toHaveTextContent('More in Technique')
  expect(within(more).getByRole('link', { name: /^Control beats heavy/ })).toHaveAttribute('href', '/articles/control-beats-heavy')
})

test('should not suggest the article you are reading', async () => {
  renderAt('/articles/warming-up')
  const more = await screen.findByRole('region', { name: 'More articles' })
  expect(within(more).queryByRole('link', { name: /^How to warm up/ })).not.toBeInTheDocument()
})

test('should only link teasers to articles that exist', async () => {
  const { readFileSync, readdirSync } = await import('node:fs')
  const { join } = await import('node:path')
  const slugs = new Set(helpArticles().map((article) => article.slug))
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(join(dir, entry.name)) : entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx') ? [join(dir, entry.name)] : [],
    )
  const used = files('src').flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<ArticleTeaser slug="([^"]+)"/g)].map((match) => match[1]))
  expect(used.length).toBeGreaterThan(0)
  expect(used.filter((slug) => !slugs.has(slug))).toEqual([])
})
