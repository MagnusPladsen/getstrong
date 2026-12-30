import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '@/db/db'
import { unlockRestAudio } from './rest-alert'
import RestTimerProvider from './RestTimerProvider'

vi.mock('./rest-alert', () => ({ unlockRestAudio: vi.fn(), playRestAlert: vi.fn(), REST_FINISHED_EVENT: 'rest-finished' }))

beforeEach(async () => {
  await db.settings.clear()
  vi.mocked(unlockRestAudio).mockClear()
})

describe('RestTimerProvider', () => {
  it('should leave taps alone while no workout is open and no rest runs', async () => {
    render(<RestTimerProvider><button type="button">Tap</button></RestTimerProvider>)
    await userEvent.click(screen.getByRole('button', { name: 'Tap' }))
    expect(unlockRestAudio).not.toHaveBeenCalled()
  })

  it('should get the rest sound ready on a tap while a workout is open', async () => {
    render(<RestTimerProvider isWorkoutOpen><button type="button">Tap</button></RestTimerProvider>)
    await userEvent.click(screen.getByRole('button', { name: 'Tap' }))
    expect(unlockRestAudio).toHaveBeenCalled()
  })
})
