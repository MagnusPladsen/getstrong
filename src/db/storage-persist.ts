export type PersistRequestResult = 'granted' | 'denied' | 'unsupported'
export type PersistenceStatus = 'granted' | 'not-granted' | 'unsupported'

export async function requestPersistentStorage(): Promise<PersistRequestResult> {
  const storage = navigator.storage
  if (!storage?.persist) return 'unsupported'
  if (await storage.persisted?.()) return 'granted'
  return (await storage.persist()) ? 'granted' : 'denied'
}

export async function getPersistenceStatus(): Promise<PersistenceStatus> {
  const storage = navigator.storage
  if (!storage?.persisted) return 'unsupported'
  return (await storage.persisted()) ? 'granted' : 'not-granted'
}
