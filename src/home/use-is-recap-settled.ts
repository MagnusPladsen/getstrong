import { useState } from 'react'
import { useXpData } from '@/xp/load-xp'
import { isRecapUndecided } from './home-snapshot'

/**
 * False only while nobody knows whether the recap will show: the workouts are not read yet and nothing was
 * remembered from an earlier visit. Home holds the cards under the recap back for that moment, so the recap
 * never pushes them down.
 */
export function useIsRecapSettled(): boolean {
  const data = useXpData()
  const [wasUndecided] = useState(() => isRecapUndecided())
  return data !== undefined || !wasUndecided
}
