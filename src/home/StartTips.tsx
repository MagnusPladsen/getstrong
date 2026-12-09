import { useState } from 'react'
import { SyncCard } from '@/sync/SyncCard'
import { InstallCard } from './InstallCard'
import { shouldShowInstallTip } from './install-tip'

/** One tip at a time: installing comes first, signing in to sync after it. */
export function StartTips() {
  const [isInstallShowing, setIsInstallShowing] = useState(shouldShowInstallTip)
  return isInstallShowing ? <InstallCard onDismiss={() => setIsInstallShowing(false)} /> : <SyncCard />
}
