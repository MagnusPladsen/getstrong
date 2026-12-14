import { useEffect, useState } from 'react'
import { t } from '@/i18n/translate'
import { formatElapsed } from '@/lib/parse-number'

const TICK_MS = 1000

interface ElapsedTimerProps {
  startedAt: number
  className?: string
}

export default function ElapsedTimer({ startedAt, className = 'font-display text-5xl font-bold tabular-nums' }: ElapsedTimerProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(interval)
  }, [])

  return (
    <time
      aria-label={t('session.elapsed')}
      dateTime={`PT${Math.max(0, Math.floor((now - startedAt) / 1000))}S`}
      className={className}
    >
      {formatElapsed(now - startedAt)}
    </time>
  )
}
