import { createUpdateGate } from './update-gate'

describe('update gate', () => {
  it('applies an update immediately when no workout is active', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.reportActiveSession(false)
    gate.requestUpdate()

    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })

  it('holds an update while a workout is active and applies it once the workout ends', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.reportActiveSession(true)
    gate.requestUpdate()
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

    gate.requestUpdate()
    gate.reportActiveSession(false)
    gate.reportActiveSession(false)

    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })

  it('holds a request made before the first report, then applies once if idle', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.requestUpdate()
    expect(applyUpdate).not.toHaveBeenCalled()

    gate.reportActiveSession(false)
    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })

  it('holds a request made before the first report until the workout ends if active', () => {
    const applyUpdate = vi.fn()
    const gate = createUpdateGate(applyUpdate)

    gate.requestUpdate()
    gate.reportActiveSession(true)
    expect(applyUpdate).not.toHaveBeenCalled()

    gate.reportActiveSession(false)
    expect(applyUpdate).toHaveBeenCalledTimes(1)
  })
})

test('should apply a waiting update when the app goes to the background, even with a workout open', () => {
  const applyUpdate = vi.fn()
  const gate = createUpdateGate(applyUpdate)
  gate.reportActiveSession(true)
  gate.requestUpdate()
  expect(applyUpdate).not.toHaveBeenCalled()
  gate.reportHidden()
  expect(applyUpdate).toHaveBeenCalledTimes(1)
  gate.reportHidden()
  expect(applyUpdate).toHaveBeenCalledTimes(1)
})

describe('held updates', () => {
  it('reports an update as held only while a workout keeps it back', () => {
    const onHeldChange = vi.fn()
    const gate = createUpdateGate(vi.fn(), onHeldChange)

    gate.requestUpdate()
    expect(onHeldChange).not.toHaveBeenCalled()
    gate.reportActiveSession(true)
    expect(onHeldChange).toHaveBeenLastCalledWith(true)
    gate.reportActiveSession(true)
    expect(onHeldChange).toHaveBeenCalledTimes(1)

    gate.reportActiveSession(false)
    expect(onHeldChange).toHaveBeenLastCalledWith(false)
    expect(onHeldChange).toHaveBeenCalledTimes(2)
  })

  it('never reports held when the update applies by itself', () => {
    const onHeldChange = vi.fn()
    const gate = createUpdateGate(vi.fn(), onHeldChange)

    gate.reportActiveSession(false)
    gate.requestUpdate()

    expect(onHeldChange).not.toHaveBeenCalled()
  })

  it('applies a held update at once when asked, and only once', () => {
    const applyUpdate = vi.fn()
    const onHeldChange = vi.fn()
    const gate = createUpdateGate(applyUpdate, onHeldChange)

    gate.applyNow()
    expect(applyUpdate).not.toHaveBeenCalled()

    gate.reportActiveSession(true)
    gate.requestUpdate()
    gate.applyNow()
    gate.applyNow()
    gate.reportHidden()

    expect(applyUpdate).toHaveBeenCalledTimes(1)
    expect(onHeldChange).toHaveBeenLastCalledWith(false)
  })
})
