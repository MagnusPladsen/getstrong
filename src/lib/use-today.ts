import { useEffect, useState } from 'react'
import { toDateKey } from '@/journal/journal-repo'

export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()))

  useEffect(() => {
    function refresh() {
      if (document.visibilityState === 'visible') setToday(toDateKey(new Date()))
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}
