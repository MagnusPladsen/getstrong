import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmHost } from '@/components/ConfirmHost'
import { answerConfirm } from '@/test/confirm-dialog'
import type { AuthState } from '@/sync/use-auth'
import { db } from '@/db/db'
import { exportData } from './backup'
import DataSection from './DataSection'

const auth = vi.hoisted(() => ({ state: { status: 'signedOut' } as AuthState }))

vi.mock('@/sync/use-auth', () => ({ useAuth: () => auth.state }))

function renderSection() {
  render(
    <>
      <DataSection actionButtonClass="" />
      <ConfirmHost />
    </>,
  )
  return userEvent.setup()
}

async function chooseBackupFile(user: ReturnType<typeof userEvent.setup>) {
  const file = new File(['{}'], 'getstrong-backup.json', { type: 'application/json' })
  await user.upload(screen.getByLabelText('Import backup'), file)
}

beforeEach(() => {
  auth.state = { status: 'signedOut' }
})

describe('DataSection', () => {
  it('should suggest signing in when data lives only on this device', () => {
    renderSection()
    expect(screen.getByText(/Your workouts are only on this device\. Sign in above to back them up automatically/)).toBeInTheDocument()
  })

  it('should say workouts are backed up to the account when signed in', () => {
    auth.state = { status: 'signedIn', email: 'lifter@example.test', userId: 'u1' }
    renderSection()
    expect(screen.getByText(/Your workouts are backed up to your account/)).toBeInTheDocument()
  })

  it('should warn that importing also replaces account data when signed in', async () => {
    auth.state = { status: 'signedIn', email: 'lifter@example.test', userId: 'u1' }
    const user = renderSection()
    await chooseBackupFile(user)
    expect(await screen.findByText('This replaces all workouts on this device and in your account.')).toBeInTheDocument()
    await answerConfirm(user, 'cancel')
  })

  it('should warn that importing replaces this device only when signed out', async () => {
    const user = renderSection()
    await chooseBackupFile(user)
    expect(await screen.findByText('This replaces all workouts on this device.')).toBeInTheDocument()
    await answerConfirm(user, 'cancel')
  })

  it('should show the result of a restored backup in a dialog', async () => {
    const user = renderSection()
    const backup = JSON.stringify(await exportData(db))
    await user.upload(screen.getByLabelText('Import backup'), new File([backup], 'getstrong-backup.json', { type: 'application/json' }))
    await answerConfirm(user, 'confirm')
    expect(await screen.findByRole('dialog', { name: 'Import complete' })).toBeInTheDocument()
  })

  it('should show a failed restore in a dialog', async () => {
    const user = renderSection()
    await user.upload(screen.getByLabelText('Import backup'), new File(['{"nope":1}'], 'other.json', { type: 'application/json' }))
    await answerConfirm(user, 'confirm')
    expect(await screen.findByRole('dialog', { name: 'Import failed' })).toBeInTheDocument()
  })
})
