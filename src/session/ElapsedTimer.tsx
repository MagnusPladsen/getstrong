import { useEffect, useState } from 'react'
import { formatElapsed } from '@/lib/parse-number'

const TICK_MS = 1000

interface ElapsedTimerProps {
  startedAt: number
}

export default function ElapsedTimer({ startedAt }: ElapsedTimerProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(interval)
  }, [])

  return (
    <time
      aria-label="Elapsed time"
      dateTime={`PT${Math.max(0, Math.floor((now - startedAt) / 1000))}S`}
      className="font-display text-5xl font-bold tabular-nums"
    >
      {formatElapsed(now - startedAt)}
    </time>
  )
}
