export interface UpdateGate {
  requestUpdate: (hasActiveSession: boolean) => void
  reportActiveSession: (hasActiveSession: boolean) => void
}

export function createUpdateGate(applyUpdate: () => void): UpdateGate {
  let isUpdatePending = false

  function applyPendingUpdate() {
    isUpdatePending = false
    applyUpdate()
  }

  return {
    requestUpdate(hasActiveSession) {
      if (hasActiveSession) isUpdatePending = true
      else applyPendingUpdate()
    },
    reportActiveSession(hasActiveSession) {
      if (!hasActiveSession && isUpdatePending) applyPendingUpdate()
    },
  }
}
