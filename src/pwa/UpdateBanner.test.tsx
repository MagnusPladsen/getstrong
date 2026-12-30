import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UpdateBanner } from './UpdateBanner'
import { createUpdateGate } from './update-gate'
import { resetWaitingUpdate, setWaitingUpdate } from './waiting-update'

afterEach(() => act(() => resetWaitingUpdate()))

/** Wires a gate to the banner's store the way register-sw.ts does. */
function createWiredGate(applyUpdate: () => void) {
  const gate = createUpdateGate(applyUpdate, (isHeld) => setWaitingUpdate(isHeld ? { apply: () => gate.applyNow() } : undefined))
  return gate
}

test('should show nothing when no update is waiting', () => {
  render(<UpdateBanner />)
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

test('should not show when the update can go in by itself', () => {
  const applyUpdate = vi.fn()
  const gate = createWiredGate(applyUpdate)
  render(<UpdateBanner />)
  act(() => {
    gate.requestUpdate()
    gate.reportActiveSession(false)
  })
  expect(applyUpdate).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('A new version is ready')).not.toBeInTheDocument()
})

test('should offer the update while a workout holds it back, and apply it on Update', async () => {
  const applyUpdate = vi.fn()
  const gate = createWiredGate(applyUpdate)
  render(<UpdateBanner />)
  act(() => {
    gate.reportActiveSession(true)
    gate.requestUpdate()
  })
  expect(screen.getByText('A new version is ready')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Update' }))
  expect(applyUpdate).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('A new version is ready')).not.toBeInTheDocument()
})

test('should stay away for this launch once dismissed, while the update still goes in when the workout ends', async () => {
  const applyUpdate = vi.fn()
  const gate = createWiredGate(applyUpdate)
  render(<UpdateBanner />)
  act(() => {
    gate.reportActiveSession(true)
    gate.requestUpdate()
  })
  await userEvent.click(screen.getByRole('button', { name: 'Not now' }))
  expect(screen.queryByText('A new version is ready')).not.toBeInTheDocument()
  expect(applyUpdate).not.toHaveBeenCalled()
  act(() => gate.reportActiveSession(false))
  expect(applyUpdate).toHaveBeenCalledTimes(1)
})
