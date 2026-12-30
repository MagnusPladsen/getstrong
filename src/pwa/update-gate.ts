export interface UpdateGate {
  requestUpdate: () => void
  reportActiveSession: (hasActiveSession: boolean) => void
  /** The app went to the background: nobody is typing, so a waiting update can go in even with a workout open. */
  reportHidden: () => void
  /** The person asked for the waiting update: it goes in now, workout or not. Does nothing when none waits. */
  applyNow: () => void
}

/**
 * Holds a downloaded update back while a workout is open. `onHeldChange` hears when an update starts or stops
 * being held, which is the only time the person has to act to get it.
 */
export function createUpdateGate(applyUpdate: () => void, onHeldChange: (isHeld: boolean) => void = () => undefined): UpdateGate {
  let isUpdatePending = false
  let hasActiveSession: boolean | undefined
  let isHeld = false

  function setHeld(next: boolean) {
    if (isHeld === next) return
    isHeld = next
    onHeldChange(next)
  }

  function apply() {
    if (!isUpdatePending) return
    isUpdatePending = false
    setHeld(false)
    applyUpdate()
  }

  function applyIfIdle() {
    if (!isUpdatePending) return
    if (hasActiveSession === false) apply()
    // Before the first answer about the workout nothing is held yet: the update may still go in by itself.
    else setHeld(hasActiveSession === true)
  }

  return {
    requestUpdate() {
      isUpdatePending = true
      applyIfIdle()
    },
    reportActiveSession(isActive) {
      hasActiveSession = isActive
      applyIfIdle()
    },
    reportHidden: apply,
    applyNow: apply,
  }
}
