export interface UpdateGate {
  requestUpdate: () => void
  reportActiveSession: (hasActiveSession: boolean) => void
  /** The app went to the background: nobody is typing, so a waiting update can go in even with a workout open. */
  reportHidden: () => void
}

export function createUpdateGate(applyUpdate: () => void): UpdateGate {
  let isUpdatePending = false
  let hasActiveSession: boolean | undefined

  function applyIfIdle() {
    if (!isUpdatePending || hasActiveSession !== false) return
    isUpdatePending = false
    applyUpdate()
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
    reportHidden() {
      if (!isUpdatePending) return
      isUpdatePending = false
      applyUpdate()
    },
  }
}
