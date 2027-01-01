import { useEffect, useState, type TimeHTMLAttributes } from 'react'
import { t } from '@/i18n/translate'
import { formatElapsed } from '@/lib/parse-number'

const TICK_MS = 1000

interface ElapsedTimerProps extends Omit<TimeHTMLAttributes<HTMLTimeElement>, 'dateTime' | 'children'> {
  startedAt: number
  className?: string
}

export default function ElapsedTimer({ startedAt, className = 'font-display text-5xl font-bold tabular-nums', ...timeProps }: ElapsedTimerProps) {
  const [now, setNow] = useState(() => Date.now())

  // Ticks when the shown second changes, not a second after mounting: two clocks of one workout always show the same time.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    function waitForNextSecond() {
      const intoSecondMs = (((Date.now() - startedAt) % TICK_MS) + TICK_MS) % TICK_MS
      timeout = setTimeout(() => {
        setNow(Date.now())
        waitForNextSecond()
      }, TICK_MS - intoSecondMs)
    }
    waitForNextSecond()
    return () => clearTimeout(timeout)
  }, [startedAt])

  return (
    <time
      aria-label={t('session.elapsed')}
      {...timeProps}
      dateTime={`PT${Math.max(0, Math.floor((now - startedAt) / 1000))}S`}
      className={className}
    >
      {formatElapsed(now - startedAt)}
    </time>
  )
}
