import { createUpdateGate } from './update-gate'

describe('update gate', () => {
  it('applies an update immediately when no workout is active', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.requestUpdate(false)

    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })

  it('holds an update while a workout is active and applies it once the workout ends', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.requestUpdate(true)
    gate.reportActiveSession(true)
    expect(applyUpdate).not.toHaveBeenCalled()

    gate.reportActiveSession(false)
    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })

  it('does nothing when the workout ends without a pending update', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.reportActiveSession(true)
    gate.reportActiveSession(false)

    expect(applyUpdate).not.toHaveBeenCalled()
  })

  it('applies a pending update only once', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.requestUpdate(true)
    gate.reportActiveSession(false)
    gate.reportActiveSession(false)

    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })
})
