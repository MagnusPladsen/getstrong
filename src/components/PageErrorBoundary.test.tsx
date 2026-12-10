import { render, screen } from '@testing-library/react'
import { PageErrorBoundary } from './PageErrorBoundary'

function Broken(): never {
  throw new Error('Failed to fetch dynamically imported module')
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('PageErrorBoundary', () => {
  it('should show a reload button when a page fails to render', () => {
    render(<PageErrorBoundary><Broken /></PageErrorBoundary>)
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })

  it('should try the page again when the reset key changes', () => {
    const { rerender } = render(<PageErrorBoundary resetKey="/a"><Broken /></PageErrorBoundary>)
    rerender(<PageErrorBoundary resetKey="/b"><p>Other page</p></PageErrorBoundary>)
    expect(screen.getByText('Other page')).toBeInTheDocument()
  })

  it('should render the page when nothing fails', () => {
    render(<PageErrorBoundary><p>Home</p></PageErrorBoundary>)
    expect(screen.getByText('Home')).toBeInTheDocument()
  })
})
