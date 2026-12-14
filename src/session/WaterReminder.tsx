import { Droplets } from 'lucide-react'
import { useEffect, useState } from 'react'
import { t } from '@/i18n/translate'
import { countDueReminders, readWaterState, saveWaterState, WATER_INTERVAL_MIN, type WaterReminderState } from './water-reminder'

const TICK_MS = 30_000
const VIBRATION_MS = 200

function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const intervalId = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(intervalId)
  }, [])
  return now
}

interface WaterReminderProps {
  sessionId: string
  startedAt: number
}

/** Nudges to drink every interval of a running workout; can be dismissed or muted for this workout. */
export function WaterReminder({ sessionId, startedAt }: WaterReminderProps) {
  const now = useNow()
  const [state, setState] = useState<WaterReminderState>(() => readWaterState(sessionId))
  const dueCount = countDueReminders(startedAt, now)
  const isVisible = !state.isMuted && dueCount > state.acknowledged

  useEffect(() => {
    if (isVisible) navigator.vibrate?.(VIBRATION_MS)
  }, [isVisible, dueCount])

  function update(next: WaterReminderState) {
    saveWaterState(sessionId, next)
    setState(next)
  }

  if (!isVisible) return null
  return (
    <section
      role="status"
      aria-label={t('session.water.label')}
      className="sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-30 flex items-center gap-3 rounded-2xl border border-primary bg-card p-3 shadow-lg motion-safe:animate-[gs-line-in_250ms_ease-out] lg:top-6"
    >
      <Droplets aria-hidden="true" className="size-6 shrink-0 text-primary" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{t('session.water.title')}</span>
        <span className="text-xs text-muted-foreground">{t('session.water.hint', { minutes: WATER_INTERVAL_MIN })}</span>
      </div>
      <button
        type="button"
        aria-label={t('session.water.muteLabel')}
        onClick={() => update({ ...state, isMuted: true })}
        className="min-h-11 shrink-0 px-2 text-xs text-muted-foreground underline"
      >
        {t('session.water.mute')}
      </button>
      <button
        type="button"
        onClick={() => update({ ...state, acknowledged: dueCount })}
        className="min-h-11 shrink-0 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground"
      >
        {t('session.water.done')}
      </button>
    </section>
  )
}
