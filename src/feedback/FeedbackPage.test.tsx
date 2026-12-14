import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import FeedbackPage from './FeedbackPage'

const sender = vi.hoisted(() => ({ sendFeedback: vi.fn() }))
vi.mock('./send-feedback', () => sender)
vi.mock('@/sync/use-auth', () => ({ useAuth: () => ({ status: 'signedOut' }) }))

function renderPage() {
  render(
    <MemoryRouter>
      <FeedbackPage />
    </MemoryRouter>,
  )
}

beforeEach(() => sender.sendFeedback.mockReset())

describe('FeedbackPage', () => {
  it('should send a bug report with the message and contact email', async () => {
    sender.sendFeedback.mockResolvedValue({ status: 'sent' })
    renderPage()
    await userEvent.click(screen.getByRole('radio', { name: 'Bug' }))
    await userEvent.type(screen.getByLabelText('What happened?'), 'Timer froze')
    await userEvent.type(screen.getByLabelText(/Your email/), 'lifter@example.test')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(sender.sendFeedback).toHaveBeenCalledWith(expect.objectContaining({ kind: 'bug', message: 'Timer froze', contactEmail: 'lifter@example.test' }))
  })

  it('should thank the person once it is sent', async () => {
    sender.sendFeedback.mockResolvedValue({ status: 'sent' })
    renderPage()
    await userEvent.type(screen.getByLabelText('What’s missing?'), 'Plate calculator for lb')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('heading', { name: 'Thanks for the feedback' })).toBeInTheDocument()
  })

  it('should show why sending failed', async () => {
    sender.sendFeedback.mockResolvedValue({ status: 'failed', message: 'You’re offline.' })
    renderPage()
    await userEvent.type(screen.getByLabelText('What’s missing?'), 'Something')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('You’re offline.')
  })

  it('should not send an empty message', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })
})
