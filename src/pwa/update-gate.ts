export interface UpdateGate {
  requestUpdate: () => void
  reportActiveSession: (hasActiveSession: boolean) => void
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
  }
}
